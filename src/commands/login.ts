import { setTimeout } from 'node:timers/promises';
import open from 'open';
import { z } from 'zod';
import { defineCommand } from 'zodline';
import { CLI_CLIENT_ID } from '../config/consts.js';
import type { AuthClient } from '../utils/auth-client.js';
import {
  createApiAuthClient,
  resolveResponseData,
} from '../utils/auth-client.js';
import { printNotice } from '../utils/diagnostics.js';
import { resolveApiError } from '../utils/error-mapping.js';
import {
  LoginDeniedError,
  LoginExpiredError,
  MissingUrlError,
  NotLoggedInError,
} from '../utils/errors.js';
import { defineCommandOptions } from '../utils/global-options.js';
import { writeToken } from '../utils/token-store.js';
import { readUserConfig, writeUserConfig } from '../utils/user-config.js';

interface DeviceAuthorization {
  deviceCode: string;
  expiresAt: Date;
  intervalSeconds: number;
  userCode: string;
  verificationUrl: string;
}

const DEVICE_CODE_GRANT_TYPE = 'urn:ietf:params:oauth:grant-type:device_code';

const SLOW_DOWN_INCREMENT_SECONDS = 5;

export default defineCommand({
  description:
    'Log in to your Harblet by approving a one-time code in the browser.',
  examples: [
    'harblet login --url https://harblet.example.com',
    'harblet login',
  ],
  options: defineCommandOptions({
    url: z
      .url({
        error:
          'Expected an absolute http or https URL such as https://harblet.example.com',
        protocol: z.regexes.httpProtocol,
      })
      .transform(url => url.replace(/\/+$/, ''))
      .optional()
      .describe(
        'The address of your Harblet. Defaults to the one you logged in to last.',
      ),
  }),
  action: async options => {
    const url = options.url ?? readUserConfig().url;
    if (url === undefined) {
      throw new MissingUrlError();
    }
    const token = await fetchApprovedToken(createApiAuthClient({ url }));
    const { user } = await fetchSession(createApiAuthClient({ token, url }));
    writeToken(token);
    writeUserConfig({ ...readUserConfig(), url });
    console.log(`Logged in to ${url} as ${user.name} (${user.email}).`);
  },
});

async function fetchApprovedToken(authClient: AuthClient): Promise<string> {
  const deviceAuthorization = await fetchDeviceAuthorization(authClient);
  printNotice(
    `Open ${deviceAuthorization.verificationUrl} and approve the code ${deviceAuthorization.userCode}.\nWaiting for the approval…`,
  );
  if (process.stdin.isTTY && process.stdout.isTTY) {
    await open(deviceAuthorization.verificationUrl).catch(() => undefined);
  }
  return pollForToken(authClient, deviceAuthorization);
}

async function fetchDeviceAuthorization(
  authClient: AuthClient,
): Promise<DeviceAuthorization> {
  const {
    device_code,
    expires_in,
    interval,
    user_code,
    verification_uri_complete,
  } = resolveResponseData(
    await authClient.device.code({ client_id: CLI_CLIENT_ID }),
  );
  return {
    deviceCode: device_code,
    expiresAt: new Date(Date.now() + expires_in * 1000),
    intervalSeconds: interval,
    userCode: user_code,
    verificationUrl: verification_uri_complete,
  };
}

function fetchDeviceToken(authClient: AuthClient, deviceCode: string) {
  return authClient.device.token({
    client_id: CLI_CLIENT_ID,
    device_code: deviceCode,
    grant_type: DEVICE_CODE_GRANT_TYPE,
  });
}

async function fetchSession(authClient: AuthClient) {
  const session = resolveResponseData(await authClient.getSession());
  if (session === null) {
    throw new NotLoggedInError();
  }
  return session;
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

async function pollForToken(
  authClient: AuthClient,
  deviceAuthorization: DeviceAuthorization,
): Promise<string> {
  let intervalSeconds = deviceAuthorization.intervalSeconds;
  for (;;) {
    await setTimeout(intervalSeconds * 1000);
    if (deviceAuthorization.expiresAt <= new Date()) {
      throw new LoginExpiredError();
    }
    const response = await fetchDeviceToken(
      authClient,
      deviceAuthorization.deviceCode,
    ).catch(() => undefined);
    if (response === undefined) {
      continue;
    }
    const { data, error } = response;
    if (error === null) {
      return data.access_token;
    }
    switch (error.error) {
      case 'access_denied':
        throw new LoginDeniedError();
      case 'authorization_pending':
        break;
      case 'expired_token':
        throw new LoginExpiredError();
      case 'slow_down':
        intervalSeconds += SLOW_DOWN_INCREMENT_SECONDS;
        break;
      default:
        if (!isTransientStatus(error.status)) {
          throw resolveApiError(error);
        }
    }
  }
}
