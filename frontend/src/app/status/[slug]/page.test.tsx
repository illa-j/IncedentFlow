import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { jsonResponse } from '@/shared/test/test-utils';

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound: notFoundMock,
}));

import PublicStatusPage, { generateMetadata } from './page';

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
  notFoundMock.mockClear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PublicStatusPage server route', () => {
  it('server-renders status content and builds metadata from the page', async () => {
    vi.stubEnv('INTERNAL_API_URL', 'http://api.internal:8000');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://app.incidentflow.test');
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(jsonResponse(publicPage));
    });
    vi.stubGlobal('fetch', fetchMock);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'acme-status' }),
    });
    expect(metadata.title).toBe('Acme Status — IncidentFlow Status');
    expect(metadata.description).toBe(
      'Current availability for Acme services.',
    );
    expect(metadata.alternates).toEqual({
      canonical: 'https://app.incidentflow.test/status/acme-status',
    });
    expect(metadata.openGraph).toMatchObject({
      url: 'https://app.incidentflow.test/status/acme-status',
      title: 'Acme Status — IncidentFlow Status',
      description: 'Current availability for Acme services.',
      images: [
        expect.objectContaining({
          url: 'https://app.incidentflow.test/og-image.png',
        }),
      ],
    });

    const element = await PublicStatusPage({
      params: Promise.resolve({ slug: 'acme-status' }),
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000, retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Acme Status' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Production API' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.internal:8000/public/status/acme-status',
      { next: { revalidate: 30 } },
    );
    expect(
      fetchMock.mock.calls.every(([input]) =>
        String(input).startsWith('http://api.internal:8000/'),
      ),
    ).toBe(true);
  });

  it('calls notFound for unknown or private slugs', async () => {
    vi.stubEnv('INTERNAL_API_URL', 'http://api.internal:8000');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://app.incidentflow.test');
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonResponse({ detail: 'Status page not found' }, 404, 'Not Found'),
        ),
      ),
    );

    await expect(
      PublicStatusPage({
        params: Promise.resolve({ slug: 'missing-status' }),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalledTimes(1);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'missing-status' }),
    });
    expect(metadata.title).toBe('Status — IncidentFlow');
  });
});
