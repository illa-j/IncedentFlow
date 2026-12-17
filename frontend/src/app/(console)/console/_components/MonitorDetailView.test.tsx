import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonitorDetailView } from './MonitorDetailView';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const baseMonitor = {
  id: 'monitor-1',
  name: 'Production API',
  url: 'https://api.example.com/health',
  method: 'GET',
  expected_status: 200,
  interval_seconds: 60,
  timeout_seconds: 10,
  is_active: true,
  status: 'operational',
  consecutive_failures: 0,
  failure_threshold: 2,
  last_status_code: 200,
  last_latency_ms: 84,
  last_error: null,
  last_checked_at: '2026-12-17T10:00:00Z',
  next_check_at: '2026-12-17T10:01:00Z',
  created_at: '2026-12-17T09:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
  uptime_24h: 99.98,
  uptime_90d: 99.95,
  avg_latency_ms: 84,
};

function createFetchMock(
  getMonitor: () => typeof baseMonitor,
  options: { readonly deleteStatus?: number } = {},
) {
  const requests: Array<{
    url: string;
    method: string;
    body?: Record<string, unknown>;
    headers: Headers;
  }> = [];

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    const body =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : undefined;
    const headers = new Headers(init?.headers);
    requests.push({ url, method, body, headers });

    if (url === '/api/monitors/monitor-1' && method === 'GET') {
      return Promise.resolve(
        jsonResponse({ ...getMonitor(), recent_checks: [] }),
      );
    }
    if (url.startsWith('/api/monitors/monitor-1/checks') && method === 'GET') {
      return Promise.resolve(jsonResponse([]));
    }
    if (url.startsWith('/api/monitors/monitor-1/stats') && method === 'GET') {
      return Promise.resolve(
        jsonResponse({
          monitor_id: 'monitor-1',
          range: '24h',
          uptime_percent: null,
          avg_latency_ms: null,
          points: [],
        }),
      );
    }
    if (url.startsWith('/api/incidents') && method === 'GET') {
      return Promise.resolve(jsonResponse([]));
    }
    if (url === '/api/monitors/monitor-1' && method === 'PATCH') {
      return Promise.resolve(
        jsonResponse({ ...getMonitor(), ...body, recent_checks: undefined }),
      );
    }
    if (url === '/api/monitors/monitor-1' && method === 'DELETE') {
      if (options.deleteStatus && options.deleteStatus >= 400) {
        return Promise.resolve(
          jsonResponse(
            { detail: 'Service temporarily unavailable' },
            options.deleteStatus,
            'Service Unavailable',
          ),
        );
      }
      return Promise.resolve(jsonResponse(null, 204, 'No Content'));
    }
    throw new Error(`Unexpected request ${method} ${url}`);
  });

  return { fetchMock, requests };
}

beforeEach(() => {
  pushMock.mockReset();
  useWorkspaceStore.setState({
    monitorStatus: 'all',
    monitorQuery: '',
    createMonitorOpen: false,
    recentlyViewed: [],
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('MonitorDetailView monitor management', () => {
  it('shows the extracted loading state while the monitor is pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => undefined)),
    );

    renderWithQuery(<MonitorDetailView monitorId="monitor-1" />);

    expect(screen.getByText('Loading monitor…')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('edits a monitor from the detail page and updates the view', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=detail-csrf; path=/';
    let currentMonitor = { ...baseMonitor };
    const { fetchMock, requests } = createFetchMock(() => currentMonitor);
    const originalFetch = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((input, init) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      if (url === '/api/monitors/monitor-1' && method === 'PATCH') {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        currentMonitor = { ...currentMonitor, ...body };
      }
      return originalFetch!(input, init);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorDetailView monitorId="monitor-1" />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Production API' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit monitor' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Edit monitor' }),
    ).toBeInTheDocument();

    const nameInput = within(dialog).getByLabelText('Name');
    expect(nameInput).toHaveValue('Production API');
    await user.clear(nameInput);
    await user.type(nameInput, 'Production API v2');
    await user.click(
      within(dialog).getByRole('checkbox', { name: /Monitoring active/i }),
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    );

    expect(await screen.findByText('Monitor updated.')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Production API v2',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const patchRequest = requests.find(
      (request) =>
        request.url === '/api/monitors/monitor-1' && request.method === 'PATCH',
    );
    expect(patchRequest).toBeDefined();
    expect(patchRequest?.headers.get('X-CSRF-Token')).toBe('detail-csrf');
    expect(patchRequest?.body).toMatchObject({
      name: 'Production API v2',
      is_active: false,
    });
  });

  it('confirms deletion, calls DELETE and navigates back to the console', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=delete-csrf; path=/';
    const { fetchMock, requests } = createFetchMock(() => baseMonitor);
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorDetailView monitorId="monitor-1" />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Production API' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete monitor' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/permanently removes its check history/),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Production API')).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete monitor' }),
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/console');
    });
    const deleteRequest = requests.find(
      (request) =>
        request.url === '/api/monitors/monitor-1' &&
        request.method === 'DELETE',
    );
    expect(deleteRequest).toBeDefined();
    expect(deleteRequest?.headers.get('X-CSRF-Token')).toBe('delete-csrf');
  });

  it('keeps range changes and sheet toggles isolated from unrelated queries', async () => {
    const user = userEvent.setup();
    const { fetchMock, requests } = createFetchMock(() => baseMonitor);
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorDetailView monitorId="monitor-1" />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Production API' }),
    ).toBeInTheDocument();
    await screen.findByText('No check history for this range yet.');
    await screen.findByText('No incidents recorded for this monitor.');

    const initialMonitorRequests = requests.filter(
      (request) =>
        request.url === '/api/monitors/monitor-1' && request.method === 'GET',
    ).length;
    const initialIncidentRequests = requests.filter((request) =>
      request.url.startsWith('/api/incidents'),
    ).length;
    const initialRequestCount = requests.length;

    await user.click(screen.getByRole('button', { name: 'Edit monitor' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(requests.length).toBe(initialRequestCount);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Cancel',
      }),
    );

    await user.click(screen.getByRole('button', { name: '7d — Last 7 days' }));
    await waitFor(() => {
      expect(
        requests.some((request) => request.url.includes('/stats?range=7d')),
      ).toBe(true);
      expect(
        requests.some((request) => request.url.includes('/checks?range=7d')),
      ).toBe(true);
    });

    expect(
      requests.filter(
        (request) =>
          request.url === '/api/monitors/monitor-1' && request.method === 'GET',
      ),
    ).toHaveLength(initialMonitorRequests);
    expect(
      requests.filter((request) => request.url.startsWith('/api/incidents')),
    ).toHaveLength(initialIncidentRequests);
  });

  it('shows a deletion error inside the confirmation sheet', async () => {
    const user = userEvent.setup();
    const { fetchMock } = createFetchMock(() => baseMonitor, {
      deleteStatus: 503,
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorDetailView monitorId="monitor-1" />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Production API' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete monitor' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete monitor' }),
    );

    expect(
      await within(dialog).findByText('Service temporarily unavailable'),
    ).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
