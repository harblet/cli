import { Entry } from '@napi-rs/keyring';
import {
  KEYRING_ACCOUNT_NAME,
  KEYRING_SERVICE_NAME,
} from '../config/consts.js';
import { readUserConfig, writeUserConfig } from './user-config.js';

let hasKeyringFailed = false;

export function deleteToken(): void {
  if (!hasKeyringFailed) {
    try {
      createKeyringEntry().deletePassword();
    } catch {
      hasKeyringFailed = true;
    }
  }
  deleteUserConfigToken();
}

export function readToken(): string | undefined {
  return readKeyringToken() || readUserConfig().token;
}

export function writeToken(token: string): void {
  if (!hasKeyringFailed) {
    try {
      createKeyringEntry().setPassword(token);
      deleteUserConfigToken();
      return;
    } catch {
      hasKeyringFailed = true;
    }
  }
  writeUserConfig({ ...readUserConfig(), token });
}

function createKeyringEntry(): Entry {
  return new Entry(KEYRING_SERVICE_NAME, KEYRING_ACCOUNT_NAME);
}

function deleteUserConfigToken(): void {
  const userConfig = readUserConfig();
  if (userConfig.token === undefined) {
    return;
  }
  delete userConfig.token;
  writeUserConfig(userConfig);
}

function readKeyringToken(): string | undefined {
  if (hasKeyringFailed) {
    return undefined;
  }
  try {
    return createKeyringEntry().getPassword() ?? undefined;
  } catch {
    hasKeyringFailed = true;
    return undefined;
  }
}
