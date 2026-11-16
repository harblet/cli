import { setTimeout } from 'node:timers/promises';
import open from 'open';
import { CLI_CLIENT_ID } from '../config/consts.js';
import type { AuthClient } from './auth-client.js';
import { createApiAuthClient, resolveResponseData } from './auth-client.js';
import { printNotice } from './diagnostics.js';
import { resolveApiError } from './error-mapping.js';
import {
  LoginDeniedError,
  LoginExpiredError,
  NotLoggedInError,
} from './errors.js';
import { writeToken } from './token-store.js';
import { readUserConfig, writeUserConfig } from './user-config.js';

interface DeviceAuthorization {
  deviceCode: string;
  expiresAt: Date;
  intervalSeconds: number;
  userCode: string;
  verificationUrl: string;
}

export interface LoggedInUser {
  email: string;
  name: string;
}

const DEVICE_CODE_GRANT_TYPE = 'urn:ietf:params:oauth:grant-type:device_code';

const SLOW_DOWN_INCREMENT_SECONDS = 5;

export async function logIn(url: string): Promise<LoggedInUser> {
  const token = await fetchApprovedToken(createApiAuthClient({ url }));
  const { user } = await fetchSession(createApiAuthClient({ token, url }));
  writeToken(token);
  writeUserConfig({ ...readUserConfig(), url });
  return { email: user.email, name: user.name };
}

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
