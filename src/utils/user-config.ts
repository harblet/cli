import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { CONFIG_DIRECTORY_NAME, CONFIG_FILE_NAME } from '../config/consts.js';
import { InvalidConfigError } from './errors.js';

export interface UserConfig {
  token?: string;
  url?: string;
}

export function readUserConfig(): UserConfig {
  const filePath = resolveConfigFilePath();
  if (!existsSync(filePath)) {
    return {};
  }
  const text = readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(text) as UserConfig;
  } catch {
    throw new InvalidConfigError(filePath);
  }
}

export function writeUserConfig(userConfig: UserConfig): void {
  const filePath = resolveConfigFilePath();
  mkdirSync(resolveConfigDirectoryPath(), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(userConfig, null, 2)}\n`, {
    mode: 0o600,
  });
  chmodSync(filePath, 0o600);
}

function resolveConfigDirectoryPath(): string {
  const baseDirectoryPath =
    process.platform === 'win32'
      ? (process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'))
      : process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
  return join(baseDirectoryPath, CONFIG_DIRECTORY_NAME);
}

function resolveConfigFilePath(): string {
  return join(resolveConfigDirectoryPath(), CONFIG_FILE_NAME);
}
