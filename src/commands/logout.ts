import { createApiAuthClient } from '../utils/auth-client.js';
import { defineCommand } from '../utils/command.js';
import { resolveApiError } from '../utils/error-mapping.js';
import { NotLoggedInError } from '../utils/errors.js';
import { defineCommandOptions } from '../utils/global-options.js';
import { deleteToken, readToken } from '../utils/token-store.js';
import { readUserConfig } from '../utils/user-config.js';

const UNAUTHORIZED_STATUS = 401;

export default defineCommand({
  description: 'Log out of your Harblet and remove the stored token.',
  authentication: 'optional',
  examples: ['harblet logout'],
  options: defineCommandOptions({}),
  action: async () => {
    const token = readToken();
    const { url } = readUserConfig();
    if (token === undefined || url === undefined) {
      throw new NotLoggedInError();
    }
    const { error } = await createApiAuthClient({ token, url }).revokeSession({
      token,
    });
    if (error !== null && error.status !== UNAUTHORIZED_STATUS) {
      throw resolveApiError(error);
    }
    deleteToken();
    console.log(`Logged out of ${url}.`);
  },
});
