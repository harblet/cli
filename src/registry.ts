import type { CommandRegistry } from './utils/command-registry.js';

export const commandRegistry: CommandRegistry = {
  login: () => import('./commands/login.js'),
  logout: () => import('./commands/logout.js'),
  whoami: () => import('./commands/whoami.js'),
};
