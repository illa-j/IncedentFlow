import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PublicStatusPageView } from './PublicStatusPageView';
import type { PublicStatusPage } from '@/shared/features/status-pages/schemas';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const publicPage: PublicStatusPage = {
  slug: 'acme-status',
  title: 'Acme Status',
  description: 'Current availability for Acme services.',
  updated_at: '2026-12-17T10:00:00Z',
  monitors: [
    {
      id: 'monitor-1',
      name: 'Production API',
      status: 'down',
      last_checked_at: '2026-12-17T10:00:00Z',
      uptime_24h: 97.5,
      uptime_90d: 99.4,
      avg_latency_ms: 120,
    },
    {
      id: 'monitor-2',
      name: 'Web App',
      status: 'operational',
      last_checked_at: '2026-12-17T10:00:00Z',
      uptime_24h: 100,
      uptime_90d: 99.99,
      avg_latency_ms: 80,
    },
  ],
  active_incidents: [
    {
      id: 'incident-1',
      monitor_id: 'monitor-1',
      monitor_name: 'Production API',
      title: 'Production API is down',
      severity: 'major',
      status: 'investigating',
      started_at: '2026-12-17T09:55:00Z',
      updates: [
        {
          message: 'Monitor detected as down: Could not connect to target.',
          status: 'investigating',
          created_at: '2026-12-17T09:55:00Z',
        },
      ],
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PublicStatusPageView', () => {
  it('renders overall status, active incidents and monitored services', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      void input;
      return Promise.resolve(jsonResponse(publicPage));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<PublicStatusPageView slug="acme-status" />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme Status' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Active outage')).toBeInTheDocument();
    expect(
      screen.getByText('1 of 2 monitored services are currently down.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Production API is down')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Monitor detected as down: Could not connect to target.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Production API' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Web App' }),
    ).toBeInTheDocument();
    expect(screen.getByText('97.5%')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/public/status/acme-status');
  });

  it('renders initial server data immediately without a client request', () => {
    const fetchMock = vi.fn(() =>
      Promise.reject(new Error('Client fetch should not run')),
    );
    vi.stubGlobal('fetch', fetchMock);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000, retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <PublicStatusPageView slug="acme-status" initialPage={publicPage} />
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Acme Status' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Production API is down')).toBeInTheDocument();
    expect(
      screen.getByText('Last updated Dec 17, 10:00 AM UTC'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows a not-found state for private or unknown status pages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonResponse({ detail: 'Status page not found' }, 404, 'Not Found'),
        ),
      ),
    );

    renderWithQuery(<PublicStatusPageView slug="missing" />);

    expect(
      await screen.findByText('Status page not found'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'This status page does not exist or is no longer public.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to IncidentFlow' }),
    ).toHaveAttribute('href', '/');
  });
});
