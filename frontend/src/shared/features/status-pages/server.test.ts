import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPublicStatusPage } from './server';
import { jsonResponse } from '@/shared/test/test-utils';

const publicPage = {
  slug: 'acme-status',
  title: 'Acme Status',
  description: 'Current availability for Acme services.',
  updated_at: '2026-12-17T10:00:00Z',
  monitors: [
    {
      id: 'monitor-1',
      name: 'Production API',
      status: 'operational',
      last_checked_at: '2026-12-17T10:00:00Z',
      uptime_24h: 100,
      uptime_90d: 99.99,
      avg_latency_ms: 80,
    },
  ],
  active_incidents: [],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('loadPublicStatusPage', () => {
  it('fetches the internal public status endpoint with a 30s revalidate window', async () => {
    vi.stubEnv('INTERNAL_API_URL', 'http://api.internal:8000/');
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(publicPage)));
    vi.stubGlobal('fetch', fetchMock);

    const result = await loadPublicStatusPage('acme-status');

    expect(result).toEqual({ kind: 'found', page: publicPage });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.internal:8000/public/status/acme-status',
      { next: { revalidate: 30 } },
    );
  });

  it('maps 404 responses to not-found and other failures to error', async () => {
    vi.stubEnv('INTERNAL_API_URL', 'http://api.internal:8000');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ detail: 'Status page not found' }, 404, 'Not Found'),
      )
      .mockResolvedValueOnce(
        jsonResponse({ detail: 'Service unavailable' }, 503, 'Unavailable'),
      )
      .mockResolvedValueOnce(jsonResponse({ slug: 'invalid' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(loadPublicStatusPage('missing')).resolves.toEqual({
      kind: 'not-found',
    });
    await expect(loadPublicStatusPage('broken')).resolves.toEqual({
      kind: 'error',
    });
    await expect(loadPublicStatusPage('malformed')).resolves.toEqual({
      kind: 'error',
    });
  });

  it('maps network failures to error', async () => {
    vi.stubEnv('INTERNAL_API_URL', 'http://api.internal:8000');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );

    await expect(loadPublicStatusPage('offline')).resolves.toEqual({
      kind: 'error',
    });
  });
});
