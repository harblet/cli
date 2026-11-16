import { fetchApi } from '../utils/api-client.js';
import { defineCommand } from '../utils/command.js';
import { defineCommandOptions } from '../utils/global-options.js';
import { readUserConfig } from '../utils/user-config.js';

interface Account {
  email: string;
  name: string;
  role: string | null;
}

export default defineCommand({
  description: 'Print the user you are logged in as.',
  examples: ['harblet whoami'],
  options: defineCommandOptions({}),
  action: async () => {
    const account = await fetchApi<Account>('/account');
    const role = account.role === 'admin' ? 'an admin' : 'a member';
    console.log(
      `Logged in to ${readUserConfig().url} as ${account.name} (${account.email}), ${role}.`,
    );
  },
});
