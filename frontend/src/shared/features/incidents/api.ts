import { z } from 'zod';
import { apiRequest } from '@/shared/lib/api-client';
import {
  incidentDetailSchema,
  incidentSchema,
  type Incident,
  type IncidentDetail,
  type IncidentSeverity,
  type IncidentStatus,
} from './schemas';

export interface IncidentFilters {
  readonly status?: IncidentStatus;
  readonly severity?: IncidentSeverity;
  readonly monitorId?: string;
}

export interface IncidentUpdateInput {
  readonly message?: string;
  readonly status?: IncidentStatus;
}

function buildIncidentQuery(filters: IncidentFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.monitorId) params.set('monitor_id', filters.monitorId);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchIncidents(
  filters: IncidentFilters = {},
  signal?: AbortSignal,
): Promise<Incident[]> {
  const data = await apiRequest<unknown>(
    `/incidents${buildIncidentQuery(filters)}`,
    { signal },
  );
  return z.array(incidentSchema).parse(data);
}

export async function fetchIncident(
  incidentId: string,
  signal?: AbortSignal,
): Promise<IncidentDetail> {
  const data = await apiRequest<unknown>(
    `/incidents/${encodeURIComponent(incidentId)}`,
    { signal },
  );
  return incidentDetailSchema.parse(data);
}

export async function addIncidentUpdate(
  incidentId: string,
  input: IncidentUpdateInput,
): Promise<IncidentDetail> {
  const body: Record<string, string> = {};
  if (input.message) body.message = input.message;
  if (input.status) body.status = input.status;
  const data = await apiRequest<unknown>(
    `/incidents/${encodeURIComponent(incidentId)}/updates`,
    {
      method: 'POST',
      body,
    },
  );
  return incidentDetailSchema.parse(data);
}
