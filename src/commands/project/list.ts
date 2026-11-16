import { fetchProjects } from '../../resources/projects.js';
import { defineCommand } from '../../utils/command.js';
import { defineCommandOptions } from '../../utils/global-options.js';
import { printTable } from '../../utils/output.js';

export default defineCommand({
  description: 'List the projects of your Harblet.',
  examples: ['harblet project list'],
  options: defineCommandOptions({}),
  action: async () => {
    const projects = await fetchProjects();
    printTable({
      emptyText: 'There are no projects yet.',
      headers: ['ID', 'NAME', 'SERVICES'],
      rows: projects.map(({ id, name, services }) => [
        id,
        name,
        String(services.length),
      ]),
    });
  },
});
