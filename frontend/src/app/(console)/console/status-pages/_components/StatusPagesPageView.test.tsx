import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusPagesPageView } from './StatusPagesPageView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const publicPage = {
  id: 'page-1',
  user_id: 'user-1',
  slug: 'acme-status',
  title: 'Acme Status',
  description: 'Current availability for Acme services.',
  is_public: true,
  monitor_ids: ['monitor-1', 'monitor-2'],
  created_at: '2026-12-17T09:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
};

const privatePage = {
  ...publicPage,
  id: 'page-2',
  slug: 'internal-status',
  title: 'Internal Status',
  description: null,
  is_public: false,
  monitor_ids: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('StatusPagesPageView', () => {
  it('renders status pages with visibility badges and links', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(jsonResponse([publicPage, privatePage])),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<StatusPagesPageView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Status pages' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Acme Status')).toBeInTheDocument();
    expect(screen.getByText('Public')).toBeInTheDocument();
    expect(screen.getByText('Private')).toBeInTheDocument();
    expect(screen.getByText('/status/acme-status')).toBeInTheDocument();
    expect(screen.getByText('Internal Status')).toBeInTheDocument();
    const publicLink = screen.getByRole('link', {
      name: 'Open public page',
    });
    expect(publicLink).toHaveAttribute('href', '/status/acme-status');
    expect(
      screen.getAllByRole('link', { name: 'Manage page' })[0],
    ).toHaveAttribute('href', '/console/status-pages/page-1');
  });

  it('creates a status page from the sheet and refreshes the list', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=page-csrf; path=/';
    let pages = [privatePage];
    const created = {
      ...publicPage,
      id: 'page-3',
      slug: 'new-status',
      title: 'New Status',
      description: null,
      monitor_ids: [],
    };
    const requests: Array<{ url: string; method: string; body?: unknown }> = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const body =
        typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ url, method, body });
      if (url === '/api/status-pages' && method === 'GET') {
        return Promise.resolve(jsonResponse(pages));
      }
      if (url === '/api/status-pages' && method === 'POST') {
        pages = [created, ...pages];
        return Promise.resolve(jsonResponse(created, 201, 'Created'));
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<StatusPagesPageView />);
    expect(await screen.findByText('Internal Status')).toBeInTheDocument();

    const createButtons = screen.getAllByRole('button', {
      name: 'Create status page',
    });
    const firstCreate = createButtons[0];
    expect(firstCreate).toBeDefined();
    if (firstCreate) await user.click(firstCreate);

    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Title'), 'New Status');
    await user.type(within(dialog).getByLabelText('Slug'), 'new-status');
    await user.click(
      within(dialog).getByRole('checkbox', { name: /Public page/i }),
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Create status page' }),
    );

    expect(
      await screen.findByText('Status page "New Status" created.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('New Status')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const post = requests.find(
      (request) =>
        request.method === 'POST' && request.url === '/api/status-pages',
    );
    expect(post?.body).toEqual({
      title: 'New Status',
      slug: 'new-status',
      description: null,
      is_public: true,
    });
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(
          ([url]) => String(url) === '/api/status-pages',
        ),
      ).toHaveLength(3);
    });
  });
});
