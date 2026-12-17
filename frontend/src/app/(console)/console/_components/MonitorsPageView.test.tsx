import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonitorsPageView } from './MonitorsPageView';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const monitor = {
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

const downMonitor = {
  ...monitor,
  id: 'monitor-2',
  name: 'Billing API',
  url: 'https://billing.example.com/health',
  status: 'down',
  last_status_code: 503,
  last_error: 'Expected 200, got 503',
};

function statValue(label: string): string | null | undefined {
  return screen
    .getByText(label, { selector: 'dt' })
    .closest('div')
    ?.querySelector('dd')?.textContent;
}

beforeEach(() => {
  useWorkspaceStore.setState({
    monitorStatus: 'all',
    monitorQuery: '',
    monitorFiltersResetCount: 0,
    createMonitorOpen: false,
    recentlyViewed: [],
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MonitorsPageView', () => {
  it('loads monitors with query states, debounces search and opens the create sheet', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      expect(init).toMatchObject({ method: 'GET', credentials: 'include' });
      return Promise.resolve(jsonResponse([monitor]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorsPageView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Monitors' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Production API')).toBeInTheDocument();
    expect(screen.getAllByText('Operational').length).toBeGreaterThan(0);
    expect(screen.getByText('Total monitors')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/monitors');

    const search = screen.getByRole('searchbox', { name: 'Search monitors' });
    await user.type(search, 'API 0');
    expect(search).toHaveValue('API 0');
    await waitFor(() => {
      expect(useWorkspaceStore.getState().monitorQuery).toBe('API 0');
    });
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) =>
          String(input).includes('search=API+0'),
        ),
      ).toBe(true);
    });
    const searchCalls = fetchMock.mock.calls
      .map(([input]) => String(input))
      .filter((url) => url.includes('search='));
    expect(searchCalls).toEqual(['/api/monitors?search=API+0']);

    const addButtons = screen.getAllByRole('button', {
      name: 'Add monitor',
    });
    const firstAddButton = addButtons[0];
    expect(firstAddButton).toBeDefined();
    if (firstAddButton) {
      await user.click(firstAddButton);
    }
    expect(useWorkspaceStore.getState().createMonitorOpen).toBe(true);
  });

  it('shows an error with retry and then renders the empty state', async () => {
    const user = userEvent.setup();
    let calls = 0;
    const fetchMock = vi.fn(() => {
      calls += 1;
      if (calls === 1) {
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorsPageView />);

    expect(
      await screen.findByText("Couldn't load monitors"),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unable to reach the server. Please try again.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No monitors yet.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole('button', { name: 'Add monitor' })).toHaveLength(
      2,
    );
  });

  it('shows a distinct empty state when filters produce no matches', async () => {
    useWorkspaceStore.setState({ monitorStatus: 'down' });
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/monitors') {
        return Promise.resolve(jsonResponse([monitor, downMonitor]));
      }
      expect(url).toBe('/api/monitors?status=down');
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorsPageView />);

    expect(
      await screen.findByText('No monitors match your filters.'),
    ).toBeInTheDocument();
    expect(statValue('Total monitors')).toBe('2');
  });

  it('keeps summary counts for all monitors while the list is filtered', async () => {
    useWorkspaceStore.setState({ monitorStatus: 'down' });
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/monitors') {
        return Promise.resolve(jsonResponse([monitor, downMonitor]));
      }
      expect(url).toBe('/api/monitors?status=down');
      return Promise.resolve(jsonResponse([downMonitor]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<MonitorsPageView />);

    expect(await screen.findByText('Billing API')).toBeInTheDocument();
    expect(screen.queryByText('Production API')).not.toBeInTheDocument();
    expect(statValue('Total monitors')).toBe('2');
    expect(statValue('Operational')).toBe('1');
    expect(statValue('Needs attention')).toBe('1');
  });
});
