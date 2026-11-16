import { z } from 'zod';
import { fetchApi } from '../utils/api-client.js';
import { MissingParameterError, UnknownNameError } from '../utils/errors.js';

export interface Project {
  id: string;
  name: string;
  services: { id: string }[];
}

export const projectOptionShape = {
  project: z.string().optional().describe('The project, by id or name.'),
};

export function fetchProjects(): Promise<Project[]> {
  return fetchApi<Project[]>('/projects');
}

export async function fetchProject(
  reference: string | undefined,
): Promise<Project> {
  if (reference === undefined) {
    throw new MissingParameterError('--project', {
      fix: 'Pass --project with the id or name of a project, as "harblet project list" prints them.',
    });
  }
  const project = (await fetchProjects()).find(
    ({ id, name }) => id === reference || name === reference,
  );
  if (project === undefined) {
    throw new UnknownNameError(`There is no project "${reference}".`, {
      fix: 'Run "harblet project list" to see the projects.',
    });
  }
  return project;
}
