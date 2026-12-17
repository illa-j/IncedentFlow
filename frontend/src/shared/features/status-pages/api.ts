import { apiRequest } from '@/shared/lib/api-client';
import {
  publicStatusPageSchema,
  statusPageSchema,
  type PublicStatusPage,
  type StatusPage,
  type StatusPageFormValues,
} from './schemas';

function toStatusPagePayload(values: StatusPageFormValues) {
  const description = values.description.trim();
  return {
    title: values.title.trim(),
    slug: values.slug.trim().toLowerCase(),
    description: description || null,
    is_public: values.is_public,
  };
}

export async function fetchStatusPages(
  signal?: AbortSignal,
): Promise<StatusPage[]> {
  const data = await apiRequest<unknown>('/status-pages', { signal });
  return statusPageSchema.array().parse(data);
}

export async function fetchStatusPage(
  pageId: string,
  signal?: AbortSignal,
): Promise<StatusPage> {
  const data = await apiRequest<unknown>(
    `/status-pages/${encodeURIComponent(pageId)}`,
    { signal },
  );
  return statusPageSchema.parse(data);
}

export async function createStatusPage(
  values: StatusPageFormValues,
): Promise<StatusPage> {
  const data = await apiRequest<unknown>('/status-pages', {
    method: 'POST',
    body: toStatusPagePayload(values),
  });
  return statusPageSchema.parse(data);
}

export async function updateStatusPage(
  pageId: string,
  values: StatusPageFormValues,
): Promise<StatusPage> {
  const data = await apiRequest<unknown>(
    `/status-pages/${encodeURIComponent(pageId)}`,
    {
      method: 'PATCH',
      body: toStatusPagePayload(values),
    },
  );
  return statusPageSchema.parse(data);
}

export async function deleteStatusPage(pageId: string): Promise<void> {
  await apiRequest<void>(`/status-pages/${encodeURIComponent(pageId)}`, {
    method: 'DELETE',
  });
}

export async function attachStatusPageMonitor(
  pageId: string,
  monitorId: string,
): Promise<void> {
  await apiRequest<void>(
    `/status-pages/${encodeURIComponent(pageId)}/monitors`,
    {
      method: 'POST',
      body: { monitor_id: monitorId },
    },
  );
}

export async function detachStatusPageMonitor(
  pageId: string,
  monitorId: string,
): Promise<void> {
  await apiRequest<void>(
    `/status-pages/${encodeURIComponent(pageId)}/monitors/${encodeURIComponent(monitorId)}`,
    { method: 'DELETE' },
  );
}

export async function fetchPublicStatusPage(
  slug: string,
  signal?: AbortSignal,
): Promise<PublicStatusPage> {
  const data = await apiRequest<unknown>(
    `/public/status/${encodeURIComponent(slug)}`,
    { signal },
  );
  return publicStatusPageSchema.parse(data);
}
