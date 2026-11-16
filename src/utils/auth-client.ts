import { createAuthClient } from 'better-auth/client';
import { deviceAuthorizationClient } from 'better-auth/client/plugins';
import { USER_AGENT } from '../config/consts.js';
import type { ApiErrorResponse } from './error-mapping.js';
import { resolveApiError } from './error-mapping.js';
import { UnreachableError } from './errors.js';

export type AuthClient = ReturnType<typeof createApiAuthClient>;

interface AuthResponse {
  data: unknown;
  error: ApiErrorResponse | null;
}

type AuthResponseData<TResponse> = TResponse extends {
  data: infer TData;
  error: null;
}
  ? TData
  : never;

export function createApiAuthClient({
  token,
  url,
}: {
  token?: string;
  url: string;
}) {
  return createAuthClient({
    baseURL: `${url}/api/auth`,
    fetchOptions: {
      auth: token === undefined ? undefined : { token, type: 'Bearer' },
      customFetchImpl: (input, init) =>
        fetch(input, init).catch((cause: unknown) => {
          throw new UnreachableError(url, { cause });
        }),
      headers: { 'User-Agent': USER_AGENT },
    },
    plugins: [deviceAuthorizationClient()],
  });
}

export function resolveResponseData<TResponse extends AuthResponse>(
  response: TResponse,
): AuthResponseData<TResponse> {
  if (response.error !== null) {
    throw resolveApiError(response.error);
  }
  return response.data as AuthResponseData<TResponse>;
}
