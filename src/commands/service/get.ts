import { fetchProject, projectOptionShape } from '../../resources/projects.js';
import {
  fetchService,
  resolveAddressDetails,
  resolveSourceText,
  resolveStatusText,
  resolveTypeText,
  serviceOptionShape,
} from '../../resources/services.js';
import { defineCommand } from '../../utils/command.js';
import { defineCommandOptions } from '../../utils/global-options.js';
import type { Detail } from '../../utils/output.js';
import { printDetails } from '../../utils/output.js';

export default defineCommand({
  description: 'Print a service of a project.',
  examples: [
    'harblet service get --project blog --service web',
    'harblet service get --project blog --service postgres',
  ],
  options: defineCommandOptions({
    ...serviceOptionShape,
    ...projectOptionShape,
  }),
  action: async options => {
    const project = await fetchProject(options.project);
    const service = await fetchService(options.service, project);
    const branchDetails: Detail[] =
      service.branch === null ? [] : [['Branch', service.branch]];
    printDetails([
      ['ID', service.id],
      ['Name', service.name],
      ['Project', project.name],
      ['Type', resolveTypeText(service)],
      ['Source', resolveSourceText(service)],
      ...branchDetails,
      ['Status', resolveStatusText(service)],
      ...resolveAddressDetails(service),
    ]);
  },
});
