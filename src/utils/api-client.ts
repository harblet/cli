import { USER_AGENT } from '../config/consts.js';
import type { CliError } from './errors.js';
import {
  ApiError,
  NotLoggedInError,
  SessionEndedError,
  UnexpectedResponseError,
  UnreachableError,
} from './errors.js';
import { readToken } from './token-store.js';
import { readUserConfig } from './user-config.js';

const UNAUTHORIZED_STATUS = 401;

export async function fetchApi<TResponse>(
  path: string,
  { method = 'GET' }: { method?: 'GET' | 'POST' } = {},
): Promise<TResponse> {
  const token = readToken();
  const { url } = readUserConfig();
  if (token === undefined || url === undefined) {
    throw new NotLoggedInError();
  }
  const response = await fetch(`${url}/api${path}`, {
    method,
    headers: { 'Authorization': `Bearer ${token}`, 'User-Agent': USER_AGENT },
  }).catch((cause: unknown) => {
    throw new UnreachableError(url, { cause });
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw resolveResponseError(response.status, body);
  }
  if (body === undefined) {
    throw new UnexpectedResponseError(response.status);
  }
  return body as TResponse;
}

function resolveResponseError(status: number, body: unknown): CliError {
  if (status === UNAUTHORIZED_STATUS) {
    return new SessionEndedError();
  }
  const message =
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
      ? body.message
      : undefined;
  return message === undefined
    ? new UnexpectedResponseError(status)
    : new ApiError({ code: 'api_error', message, status });
}
