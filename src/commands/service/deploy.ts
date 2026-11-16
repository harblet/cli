import {
  createDeployment,
  followDeployment,
} from '../../resources/deployments.js';
import { fetchProject, projectOptionShape } from '../../resources/projects.js';
import { fetchService, serviceOptionShape } from '../../resources/services.js';
import { defineCommand } from '../../utils/command.js';
import { printNotice } from '../../utils/diagnostics.js';
import {
  DeploymentCancelledError,
  DeploymentFailedError,
} from '../../utils/errors.js';
import { defineCommandOptions } from '../../utils/global-options.js';

export default defineCommand({
  description:
    'Deploy a service and follow its logs until the deployment succeeds or fails.',
  examples: [
    'harblet service deploy --project blog --service web',
    'harblet service deploy --project blog --service 0199a4c2-6b1e-7c3a-9f4d-2e8b5a1c7d90',
  ],
  options: defineCommandOptions({
    ...serviceOptionShape,
    ...projectOptionShape,
  }),
  action: async options => {
    const project = await fetchProject(options.project);
    const service = await fetchService(options.service, project);
    const { id } = await createDeployment(service);
    printNotice(`Started the deployment ${id} of ${service.name}.`);
    const deployment = await followDeployment(id);
    if (deployment.status === 'failed') {
      throw new DeploymentFailedError(deployment.error);
    }
    if (deployment.status === 'cancelled') {
      throw new DeploymentCancelledError();
    }
    console.log(`Deployed ${service.name}.`);
  },
});
