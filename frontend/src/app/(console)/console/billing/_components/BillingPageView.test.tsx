import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BillingPageView } from './BillingPageView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const plans = [
  {
    id: 'starter',
    name: 'Starter',
    stars_price: 0,
    duration_days: 0,
    features: ['5 monitors', '1 public Status Page'],
    limits: { max_monitors: 5, max_status_pages: 1 },
  },
  {
    id: 'pro',
    name: 'Pro',
    stars_price: 190,
    duration_days: 30,
    features: ['25 monitors', '5 public Status Pages'],
    limits: { max_monitors: 25, max_status_pages: 5 },
  },
  {
    id: 'team',
    name: 'Team',
    stars_price: 490,
    duration_days: 30,
    features: ['100 monitors', '20 public Status Pages'],
    limits: { max_monitors: 100, max_status_pages: 20 },
  },
];

const starterStatus = {
  plan: 'starter',
  status: 'active',
  expires_at: null,
  auto_renew: false,
  telegram_ready: true,
  limits: { max_monitors: 5, max_status_pages: 1 },
};

const proStatus = {
  plan: 'pro',
  status: 'active',
  expires_at: '2027-01-16T12:00:00Z',
  auto_renew: false,
  telegram_ready: true,
  limits: { max_monitors: 25, max_status_pages: 5 },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('BillingPageView', () => {
  it('creates a Stars checkout, opens Telegram and detects activation', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=billing-csrf; path=/';
    let currentStatus: typeof starterStatus | typeof proStatus = starterStatus;
    const requests: Array<{ url: string; method: string; body?: unknown }> = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const body =
        typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ url, method, body });
      if (url === '/api/billing/plans' && method === 'GET') {
        return Promise.resolve(jsonResponse(plans));
      }
      if (url === '/api/billing/me' && method === 'GET') {
        return Promise.resolve(jsonResponse(currentStatus));
      }
      if (url === '/api/billing/checkout' && method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              payment_id: 'payment-1',
              invoice_url: 'https://t.me/invoice/1',
              amount_stars: 190,
              currency: 'XTR',
            },
            201,
            'Created',
          ),
        );
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderWithQuery(<BillingPageView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Billing' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Current plan' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('190')).toBeInTheDocument();
    expect(screen.getByText('490')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Upgrade to Pro' }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        'https://t.me/invoice/1',
        '_blank',
        'noopener,noreferrer',
      );
    });
    const checkout = requests.find(
      (request) =>
        request.method === 'POST' && request.url === '/api/billing/checkout',
    );
    expect(checkout?.body).toEqual({ plan_id: 'pro' });
    expect(
      await screen.findByText(/Waiting for payment in Telegram — Pro/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open Telegram invoice' }),
    ).toHaveAttribute('href', 'https://t.me/invoice/1');

    currentStatus = proStatus;
    await user.click(screen.getByRole('button', { name: 'Refresh status' }));

    expect(
      await screen.findByText('Payment received — your Pro plan is active.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText(/Waiting for payment in Telegram/),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(
      screen.getAllByText('25 monitors · 5 status pages').length,
    ).toBeGreaterThan(0);
  });

  it('requires Telegram to be connected before checkout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/billing/plans') {
          return Promise.resolve(jsonResponse(plans));
        }
        return Promise.resolve(
          jsonResponse({
            ...starterStatus,
            telegram_ready: false,
          }),
        );
      }),
    );

    renderWithQuery(<BillingPageView />);

    expect(
      await screen.findByRole('link', {
        name: 'Connect Telegram to pay',
      }),
    ).toHaveAttribute('href', '/console/settings');
    const proButton = await screen.findByRole('button', {
      name: 'Upgrade to Pro',
    });
    expect(proButton).toBeDisabled();
    expect(
      screen.getAllByText('Connect Telegram in Settings to purchase this plan.')
        .length,
    ).toBeGreaterThan(0);
  });

  it('shows a checkout error without entering the waiting state', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=billing-csrf; path=/';
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = (init?.method ?? 'GET').toUpperCase();
        if (url === '/api/billing/plans') {
          return Promise.resolve(jsonResponse(plans));
        }
        if (url === '/api/billing/me') {
          return Promise.resolve(jsonResponse(starterStatus));
        }
        if (url === '/api/billing/checkout' && method === 'POST') {
          return Promise.resolve(
            jsonResponse(
              { detail: 'Telegram could not create the Stars invoice.' },
              502,
              'Bad Gateway',
            ),
          );
        }
        throw new Error(`Unexpected request ${method} ${url}`);
      }),
    );

    renderWithQuery(<BillingPageView />);
    await user.click(
      await screen.findByRole('button', { name: 'Upgrade to Pro' }),
    );

    expect(
      await screen.findByText('Telegram could not create the Stars invoice.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Waiting for payment in Telegram/),
    ).not.toBeInTheDocument();
  });
});
