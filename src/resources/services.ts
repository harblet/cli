import { z } from 'zod';
import { fetchApi } from '../utils/api-client.js';
import {
  AmbiguousNameError,
  MissingParameterError,
  UnknownNameError,
} from '../utils/errors.js';
import type { Detail } from '../utils/output.js';
import type { Project } from './projects.js';

type ServiceType = 'git' | 'image' | 'mysql' | 'postgres';

export interface Service {
  branch: string | null;
  databaseName: string | null;
  databaseUser: string | null;
  deployments: { id: string; status: string }[];
  hostname: string;
  id: string;
  image: string | null;
  name: string;
  port: number | null;
  repository: string | null;
  type: ServiceType;
}

const DATABASE_PORTS: Partial<Record<ServiceType, number>> = {
  mysql: 3306,
  postgres: 5432,
};

const DEPLOYMENT_STATUS_TEXTS: Record<string, string> = {
  building: 'Building',
  cancelled: 'Cancelled',
  deploying: 'Deploying',
  failed: 'Failed',
  queued: 'Queued',
  succeeded: 'Deployed',
};

const SERVICE_TYPE_TEXTS: Record<ServiceType, string> = {
  git: 'Git repository',
  image: 'Docker image',
  mysql: 'MySQL',
  postgres: 'PostgreSQL',
};

export const serviceOptionShape = {
  service: z.string().optional().describe('The service, by id or name.'),
};

export function fetchServices(project: Project): Promise<Service[]> {
  return fetchApi<Service[]>(`/projects/${project.id}/services`);
}

export async function fetchService(
  reference: string | undefined,
  project: Project,
): Promise<Service> {
  const listHint = `"harblet service list --project ${project.id}"`;
  if (reference === undefined) {
    throw new MissingParameterError('--service', {
      fix: `Pass --service with the id or name of a service, as ${listHint} prints them.`,
    });
  }
  const [service, ...otherServices] = (await fetchServices(project)).filter(
    ({ id, name }) => id === reference || name === reference,
  );
  if (service === undefined) {
    throw new UnknownNameError(
      `There is no service "${reference}" in the project ${project.name}.`,
      { fix: `Run ${listHint} to see its services.` },
    );
  }
  if (otherServices.length > 0) {
    throw new AmbiguousNameError(
      `Several services in the project ${project.name} are named "${reference}".`,
      { fix: `Pass the id instead, as ${listHint} prints it.` },
    );
  }
  return service;
}

export function resolveAddressDetails(service: Service): Detail[] {
  const databasePort = DATABASE_PORTS[service.type];
  if (databasePort === undefined) {
    return service.port === null
      ? []
      : [['Internal address', `${service.hostname}:${service.port}`]];
  }
  return [
    ['Host', service.hostname],
    ['Port', String(databasePort)],
    ['Database', service.databaseName ?? ''],
    ['Username', service.databaseUser ?? ''],
  ];
}

export function resolveSourceText(service: Service): string {
  return service.repository?.replace('https://', '') ?? service.image ?? '';
}

export function resolveStatusText(service: Service): string {
  const status = service.deployments[0]?.status ?? '';
  return DEPLOYMENT_STATUS_TEXTS[status] ?? 'Not deployed';
}

export function resolveTypeText(service: Service): string {
  return SERVICE_TYPE_TEXTS[service.type];
}
