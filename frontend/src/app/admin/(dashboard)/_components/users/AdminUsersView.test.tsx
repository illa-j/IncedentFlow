import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminSessionProvider } from '@/shared/features/admin/context';
import { AdminUsersView } from './AdminUsersView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const admin = { id: 'admin-1', username: 'admin', is_owner: true };

const user = {
  id: 'user-1',
  telegram_id: 123456,
  google_email: null,
  username: 'managed_user',
  first_name: 'Managed',
  last_name: 'User',
  language_code: 'en',
  photo_url: null,
  is_blocked: false,
  registered_at: '2026-12-17T09:00:00Z',
  last_active_at: null,
  has_telegram: true,
  has_google: false,
  plan: 'pro',
  subscription_status: 'active',
  plan_expires_at: '2027-01-16T12:00:00Z',
  telegram_linked: true,
  monitors_count: 3,
  status_pages_count: 1,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('AdminUsersView', () => {
  it('lists users and blocks a user after confirmation', async () => {
    const ui = userEvent.setup();
    document.cookie = 'csrf_token=admin-csrf; path=/';
    let blocked = false;
    const requests: Array<{ url: string; method: string; body?: unknown }> = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const body =
        typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ url, method, body });
      if (url.startsWith('/api/admin/users/?') && method === 'GET') {
        return Promise.resolve(
          jsonResponse([{ ...user, is_blocked: blocked }]),
        );
      }
      if (url.startsWith('/api/admin/users/count') && method === 'GET') {
        return Promise.resolve(jsonResponse({ total: 1 }));
      }
      if (url === '/api/admin/users/user-1' && method === 'PATCH') {
        blocked = Boolean(body?.is_blocked);
        return Promise.resolve(jsonResponse({ ...user, is_blocked: blocked }));
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(
      <AdminSessionProvider admin={admin}>
        <AdminUsersView />
      </AdminSessionProvider>,
    );

    expect(await screen.findByText('Managed User')).toBeInTheDocument();
    expect(screen.getByText('@managed_user')).toBeInTheDocument();
    expect(screen.getByText(/3 monitors/)).toBeInTheDocument();

    await ui.click(screen.getByRole('button', { name: 'Block' }));
    await screen.findByRole('dialog');
    expect(
      await screen.findByRole('heading', { name: 'Block user' }),
    ).toBeInTheDocument();
    await ui.click(screen.getByRole('button', { name: 'Block user' }));

    await waitFor(() => {
      expect(blocked).toBe(true);
    });
    expect(
      await screen.findByText('User blocked and sessions revoked.'),
    ).toBeInTheDocument();
    expect(
      requests.find(
        (request) =>
          request.method === 'PATCH' &&
          request.url === '/api/admin/users/user-1',
      )?.body,
    ).toEqual({ is_blocked: true });
  });
});
