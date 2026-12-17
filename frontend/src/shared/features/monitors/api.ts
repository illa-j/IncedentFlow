import { z } from 'zod';
import { apiRequest } from '@/shared/lib/api-client';
import {
  monitorCheckSchema,
  monitorDetailSchema,
  monitorSchema,
  monitorStatsSchema,
  type CreateMonitorValues,
  type Monitor,
  type MonitorCheck,
  type MonitorDetail,
  type MonitorRange,
  type MonitorStats,
  type MonitorStatus,
  type MonitorUpdateInput,
} from './schemas';

export interface MonitorFilters {
  readonly status?: MonitorStatus;
  readonly search?: string;
}

function buildMonitorQuery(filters: MonitorFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchMonitors(
  filters: MonitorFilters = {},
  signal?: AbortSignal,
): Promise<Monitor[]> {
  const data = await apiRequest<unknown>(
    `/monitors${buildMonitorQuery(filters)}`,
    { signal },
  );
  return z.array(monitorSchema).parse(data);
}

export async function fetchMonitor(
  monitorId: string,
  signal?: AbortSignal,
): Promise<MonitorDetail> {
  const data = await apiRequest<unknown>(
    `/monitors/${encodeURIComponent(monitorId)}`,
    { signal },
  );
  return monitorDetailSchema.parse(data);
}

export async function fetchMonitorChecks(
  monitorId: string,
  range: MonitorRange,
  signal?: AbortSignal,
): Promise<MonitorCheck[]> {
  const data = await apiRequest<unknown>(
    `/monitors/${encodeURIComponent(monitorId)}/checks?range=${range}`,
    { signal },
  );
  return z.array(monitorCheckSchema).parse(data);
}

export async function fetchMonitorStats(
  monitorId: string,
  range: MonitorRange,
  signal?: AbortSignal,
): Promise<MonitorStats> {
  const data = await apiRequest<unknown>(
    `/monitors/${encodeURIComponent(monitorId)}/stats?range=${range}`,
    { signal },
  );
  return monitorStatsSchema.parse(data);
}

export async function createMonitor(
  input: CreateMonitorValues,
): Promise<Monitor> {
  const data = await apiRequest<unknown>('/monitors', {
    method: 'POST',
    body: input,
  });
  return monitorSchema.parse(data);
}

export async function updateMonitor(
  monitorId: string,
  input: MonitorUpdateInput,
): Promise<Monitor> {
  const data = await apiRequest<unknown>(
    `/monitors/${encodeURIComponent(monitorId)}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
  return monitorSchema.parse(data);
}

export async function deleteMonitor(monitorId: string): Promise<void> {
  await apiRequest<void>(`/monitors/${encodeURIComponent(monitorId)}`, {
    method: 'DELETE',
  });
}

export async function triggerMonitorCheck(monitorId: string): Promise<void> {
  await apiRequest<unknown>(
    `/monitors/${encodeURIComponent(monitorId)}/check`,
    { method: 'POST' },
  );
}
