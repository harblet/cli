import { createInterface } from 'node:readline/promises';
import { printNotice } from './diagnostics.js';
import { NotLoggedInError } from './errors.js';
import { logIn } from './login.js';
import { readToken } from './token-store.js';
import { readUserConfig } from './user-config.js';

export async function ensureAuthentication(): Promise<void> {
  const { url } = readUserConfig();
  if (readToken() !== undefined && url !== undefined) {
    return;
  }
  if (
    url === undefined ||
    !isInteractive() ||
    !(await confirm('You are not logged in. Log in now?'))
  ) {
    throw new NotLoggedInError();
  }
  const user = await logIn(url);
  printNotice(`Logged in to ${url} as ${user.name} (${user.email}).`);
}

async function confirm(question: string): Promise<boolean> {
  const readline = createInterface({
    input: process.stdin,
    output: process.stderr,
  });
  try {
    const answer = await readline.question(`${question} (Y/n) `);
    return ['', 'y', 'yes'].includes(answer.trim().toLowerCase());
  } finally {
    readline.close();
  }
}

function isInteractive(): boolean {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}
