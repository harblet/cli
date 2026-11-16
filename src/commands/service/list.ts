import { fetchProject, projectOptionShape } from '../../resources/projects.js';
import {
  fetchServices,
  resolveSourceText,
  resolveStatusText,
} from '../../resources/services.js';
import { defineCommand } from '../../utils/command.js';
import { defineCommandOptions } from '../../utils/global-options.js';
import { printTable } from '../../utils/output.js';

export default defineCommand({
  description: 'List the services of a project.',
  examples: [
    'harblet service list --project blog',
    'harblet service list --project 0199a4c2-6b1e-7c3a-9f4d-2e8b5a1c7d90',
  ],
  options: defineCommandOptions(projectOptionShape),
  action: async options => {
    const project = await fetchProject(options.project);
    const services = await fetchServices(project);
    printTable({
      emptyText: `The project ${project.name} has no services yet.`,
      headers: ['ID', 'NAME', 'SOURCE', 'STATUS'],
      rows: services.map(service => [
        service.id,
        service.name,
        resolveSourceText(service),
        resolveStatusText(service),
      ]),
    });
  },
});
