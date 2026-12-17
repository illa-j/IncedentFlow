import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { AdminOverviewView } from './AdminOverviewView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const overview = {
  users_total: 12,
  users_new_today: 2,
  users_blocked: 1,
  telegram_linked_users: 9,
  monitors_total: 30,
  monitors_down: 2,
  monitors_paused: 3,
  open_incidents: 2,
  status_pages_total: 4,
  status_pages_public: 3,
  active_pro_subscriptions: 2,
  active_team_subscriptions: 1,
  stars_paid_30d: 870,
  stars_refunded_30d: 190,
  payments_paid_30d: 3,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AdminOverviewView', () => {
  it('renders dashboard metrics, system status and recent activity', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/admin/overview') {
          return Promise.resolve(jsonResponse(overview));
        }
        if (url === '/api/admin/system') {
          return Promise.resolve(
            jsonResponse({
              database_ok: true,
              redis_enabled: false,
              redis_ok: true,
              telegram_poller_alive: true,
              checked_at: '2026-12-17T12:00:00Z',
            }),
          );
        }
        if (url.startsWith('/api/admin/payments')) {
          return Promise.resolve(
            jsonResponse({
              items: [
                {
                  id: 'pay-1',
                  user_id: 'user-1',
                  user_name: 'Managed User',
                  username: 'managed',
                  telegram_id: 123,
                  plan: 'pro',
                  amount_stars: 190,
                  currency: 'XTR',
                  status: 'paid',
                  is_recurring: false,
                  is_first_recurring: false,
                },
              ],
              total: 1,
            }),
          );
        }
        if (url.startsWith('/api/admin/audit')) {
          return Promise.resolve(
            jsonResponse({
              items: [
                {
                  id: 'audit-1',
                  admin_id: 'admin-1',
                  admin_username: 'admin',
                  action: 'user.blocked',
                  target_type: 'user',
                  target_id: 'user-1',
                  payload: null,
                  ip_address: '127.0.0.1',
                  created_at: '2026-12-17T12:00:00Z',
                },
              ],
              total: 1,
            }),
          );
        }
        throw new Error(`Unexpected request ${url}`);
      }),
    );

    renderWithQuery(<AdminOverviewView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText('+2 today')).toBeInTheDocument();
    expect(screen.getByText('870 ⭐')).toBeInTheDocument();
    expect(screen.getByText('680 ⭐')).toBeInTheDocument();
    expect(screen.getByText('Heartbeat active')).toBeInTheDocument();
    expect(screen.getByText('Managed User')).toBeInTheDocument();
    expect(screen.getByText('user.blocked')).toBeInTheDocument();
  });
});
