import { createRequire } from 'node:module';
import type { CliMeta } from '../utils/cli.js';

export const CLI_CLIENT_ID = 'harblet-cli';
export const CONFIG_DIRECTORY_NAME = 'harblet';
export const CONFIG_FILE_NAME = 'config.json';
export const ISSUES_URL = 'https://github.com/harblet/cli/issues';
export const KEYRING_ACCOUNT_NAME = 'token';
export const KEYRING_SERVICE_NAME = 'harblet-cli';
export const PACKAGE_JSON: CliMeta = createRequire(import.meta.url)(
  '../../package.json',
);
export const USER_AGENT = `harblet-cli/${PACKAGE_JSON.version}`;
