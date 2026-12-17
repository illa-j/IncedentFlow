import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusPageDetailView } from './StatusPageDetailView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const monitors = [
  {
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
  },
  {
    id: 'monitor-2',
    name: 'Web App',
    url: 'https://app.example.com/',
    method: 'GET',
    expected_status: 200,
    interval_seconds: 60,
    timeout_seconds: 10,
    is_active: true,
    status: 'degraded',
    consecutive_failures: 1,
    failure_threshold: 2,
    last_status_code: 503,
    last_latency_ms: 320,
    last_error: 'Expected 200, got 503',
    last_checked_at: '2026-12-17T10:00:00Z',
    next_check_at: '2026-12-17T10:01:00Z',
    created_at: '2026-12-17T09:00:00Z',
    updated_at: '2026-12-17T10:00:00Z',
    uptime_24h: 95.5,
    uptime_90d: 99.1,
    avg_latency_ms: 320,
  },
];

const basePage = {
  id: 'page-1',
  user_id: 'user-1',
  slug: 'acme-status',
  title: 'Acme Status',
  description: 'Current availability for Acme services.',
  is_public: true,
  monitor_ids: ['monitor-1'],
  created_at: '2026-12-17T09:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
};

function createFetchMock(
  getPage: () => typeof basePage,
  setPage: (page: typeof basePage) => void,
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
    requests.push({ url, method, body, headers: new Headers(init?.headers) });

    if (url === '/api/status-pages/page-1' && method === 'GET') {
      return Promise.resolve(jsonResponse(getPage()));
    }
    if (url === '/api/monitors' && method === 'GET') {
      return Promise.resolve(jsonResponse(monitors));
    }
    if (url === '/api/status-pages/page-1' && method === 'PATCH') {
      const updated = { ...getPage(), ...body };
      setPage(updated);
      return Promise.resolve(jsonResponse(updated));
    }
    if (url === '/api/status-pages/page-1/monitors' && method === 'POST') {
      const monitorId = String(body?.monitor_id);
      setPage({
        ...getPage(),
        monitor_ids: [...getPage().monitor_ids, monitorId],
      });
      return Promise.resolve(jsonResponse(null, 204, 'No Content'));
    }
    if (
      url.startsWith('/api/status-pages/page-1/monitors/') &&
      method === 'DELETE'
    ) {
      const monitorId = url.split('/').pop() ?? '';
      setPage({
        ...getPage(),
        monitor_ids: getPage().monitor_ids.filter((id) => id !== monitorId),
      });
      return Promise.resolve(jsonResponse(null, 204, 'No Content'));
    }
    if (url === '/api/status-pages/page-1' && method === 'DELETE') {
      return Promise.resolve(jsonResponse(null, 204, 'No Content'));
    }
    throw new Error(`Unexpected request ${method} ${url}`);
  });
  return { fetchMock, requests };
}

afterEach(() => {
  pushMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('StatusPageDetailView', () => {
  it('edits page details, toggles visibility and manages monitors', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=status-csrf; path=/';
    let currentPage = { ...basePage };
    const { fetchMock, requests } = createFetchMock(
      () => currentPage,
      (page) => {
        currentPage = page;
      },
    );
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<StatusPageDetailView pageId="page-1" />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme Status' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Production API')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit page' }));
    const editDialog = await screen.findByRole('dialog');
    const titleInput = within(editDialog).getByLabelText('Title');
    expect(titleInput).toHaveValue('Acme Status');
    await user.clear(titleInput);
    await user.type(titleInput, 'Acme Status Updated');
    await user.click(
      within(editDialog).getByRole('button', { name: 'Save changes' }),
    );

    expect(await screen.findByText('Status page updated.')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Acme Status Updated',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Make private' }));
    expect(
      await screen.findByText('Status page is now private.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Publish page' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Private')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Monitor'), 'monitor-2');
    await user.click(screen.getByRole('button', { name: 'Attach monitor' }));
    expect(
      await screen.findByText('Monitor attached to status page.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Detach' })).toHaveLength(2);
    });

    const detachButtons = screen.getAllByRole('button', { name: 'Detach' });
    await user.click(detachButtons[0]!);
    expect(
      await screen.findByText('Monitor detached from status page.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Detach' })).toHaveLength(1);
    });

    const patchRequests = requests.filter(
      (request) => request.method === 'PATCH',
    );
    expect(patchRequests.length).toBe(2);
    expect(patchRequests[0]?.body).toMatchObject({
      title: 'Acme Status Updated',
      is_public: true,
    });
    expect(patchRequests[1]?.body).toMatchObject({ is_public: false });
    expect(
      requests.some(
        (request) =>
          request.method === 'POST' &&
          request.url === '/api/status-pages/page-1/monitors',
      ),
    ).toBe(true);
    expect(
      requests.some(
        (request) =>
          request.method === 'DELETE' &&
          request.url === '/api/status-pages/page-1/monitors/monitor-1',
      ),
    ).toBe(true);
  });

  it('confirms deletion and navigates back to the status pages list', async () => {
    const user = userEvent.setup();
    let currentPage = { ...basePage };
    const { fetchMock, requests } = createFetchMock(
      () => currentPage,
      (page) => {
        currentPage = page;
      },
    );
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<StatusPageDetailView pageId="page-1" />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme Status' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete page' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/removes the page at/)).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete status page' }),
    );
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/console/status-pages');
    });
    expect(
      requests.some(
        (request) =>
          request.method === 'DELETE' &&
          request.url === '/api/status-pages/page-1',
      ),
    ).toBe(true);
  });

  it('shows a not-found state for a missing or foreign status page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/monitors') {
          return Promise.resolve(jsonResponse(monitors));
        }
        return Promise.resolve(
          jsonResponse({ detail: 'Status page not found' }, 404, 'Not Found'),
        );
      }),
    );

    renderWithQuery(<StatusPageDetailView pageId="missing" />);
    expect(
      await screen.findByText('Status page not found'),
    ).toBeInTheDocument();
  });
});
