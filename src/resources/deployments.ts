import { setTimeout } from 'node:timers/promises';
import { fetchApi } from '../utils/api-client.js';
import { printNotice } from '../utils/diagnostics.js';
import type { Service } from './services.js';

type DeploymentStatus =
  'building' | 'cancelled' | 'deploying' | 'failed' | 'queued' | 'succeeded';

export interface Deployment {
  buildLogs: string | null;
  error: string | null;
  id: string;
  logs: string | null;
  status: DeploymentStatus;
}

type LogField = 'buildLogs' | 'logs';

const ACTIVE_STATUSES: DeploymentStatus[] = ['building', 'deploying', 'queued'];

const LOG_NOTICES: Record<LogField, string> = {
  buildLogs: 'Building…',
  logs: 'Deploying…',
};

const POLL_INTERVAL_MS = 1000;

export function createDeployment(service: Service): Promise<Deployment> {
  return fetchApi<Deployment>(`/services/${service.id}/deployments`, {
    method: 'POST',
  });
}

export async function followDeployment(id: string): Promise<Deployment> {
  const printedLineCounts: Record<LogField, number> = { buildLogs: 0, logs: 0 };
  for (;;) {
    const deployment = await fetchApi<Deployment>(`/deployments/${id}`);
    const isActive = ACTIVE_STATUSES.includes(deployment.status);
    const isBuilding = ['building', 'queued'].includes(deployment.status);
    printNewLines(deployment, {
      field: 'buildLogs',
      isFinal: !isBuilding,
      printedLineCounts,
    });
    printNewLines(deployment, {
      field: 'logs',
      isFinal: !isActive,
      printedLineCounts,
    });
    if (!isActive) {
      return deployment;
    }
    await setTimeout(POLL_INTERVAL_MS);
  }
}

function printNewLines(
  deployment: Deployment,
  {
    field,
    isFinal,
    printedLineCounts,
  }: {
    field: LogField;
    isFinal: boolean;
    printedLineCounts: Record<LogField, number>;
  },
): void {
  const lines = resolveLines(deployment[field] ?? '', { isFinal });
  const newLines = lines.slice(printedLineCounts[field]);
  if (newLines.length > 0 && printedLineCounts[field] === 0) {
    printNotice(LOG_NOTICES[field]);
  }
  for (const line of newLines) {
    console.log(line);
  }
  printedLineCounts[field] = Math.max(printedLineCounts[field], lines.length);
}

function resolveLines(
  text: string,
  { isFinal }: { isFinal: boolean },
): string[] {
  const lines = text.split('\n');
  const lastLine = lines.pop();
  return isFinal && lastLine ? [...lines, lastLine] : lines;
}
