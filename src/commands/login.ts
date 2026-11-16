import { z } from 'zod';
import { defineCommand } from '../utils/command.js';
import { MissingUrlError } from '../utils/errors.js';
import { defineCommandOptions } from '../utils/global-options.js';
import { logIn } from '../utils/login.js';
import { readUserConfig } from '../utils/user-config.js';

export default defineCommand({
  description:
    'Log in to your Harblet by approving a one-time code in the browser.',
  authentication: 'optional',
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
    const user = await logIn(url);
    console.log(`Logged in to ${url} as ${user.name} (${user.email}).`);
  },
});
