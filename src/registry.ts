import type { CommandRegistry } from './utils/command-registry.js';

export const commandRegistry: CommandRegistry = {
  'login': () => import('./commands/login.js'),
  'logout': () => import('./commands/logout.js'),
  'project list': () => import('./commands/project/list.js'),
  'service deploy': () => import('./commands/service/deploy.js'),
  'service get': () => import('./commands/service/get.js'),
  'service list': () => import('./commands/service/list.js'),
  'whoami': () => import('./commands/whoami.js'),
};
