import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPageView } from './SettingsPageView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const DEEP_LINK = 'https://t.me/incidentflow_test_bot?start=link-token';

function makeStatus(overrides: Record<string, unknown> = {}) {
  return {
    linked: false,
    notifications_enabled: false,
    telegram_username: null,
    linked_at: null,
    bot_username: 'incidentflow_test_bot',
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SettingsPageView Telegram alerts', () => {
  it('connects Telegram through a deep link and refreshes status', async () => {
    const user = userEvent.setup();
    let linked = false;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      expect(init).toMatchObject({ credentials: 'include' });
      if (url === '/api/telegram/status' && method === 'GET') {
        return Promise.resolve(
          jsonResponse(
            makeStatus({
              linked,
              notifications_enabled: linked,
              telegram_username: linked ? 'api_tester' : null,
              linked_at: linked ? '2026-12-17T10:00:00Z' : null,
            }),
          ),
        );
      }
      if (url === '/api/telegram/link-token' && method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            { deep_link: DEEP_LINK, expires_at: '2026-12-17T10:10:00Z' },
            201,
            'Created',
          ),
        );
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderWithQuery(<SettingsPageView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Not connected')).toBeInTheDocument();
    expect(screen.getByText('Bot: @incidentflow_test_bot')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Connect Telegram' }));

    expect(openSpy).toHaveBeenCalledWith(
      DEEP_LINK,
      '_blank',
      'noopener,noreferrer',
    );
    expect(
      await screen.findByText(/Telegram opened in a new tab/),
    ).toBeInTheDocument();
    expect(screen.getByText('Start')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open Telegram link' });
    expect(link).toHaveAttribute('href', DEEP_LINK);

    linked = true;
    await user.click(screen.getByRole('button', { name: 'Refresh status' }));

    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(await screen.findByText('@api_tester')).toBeInTheDocument();
  });

  it('sends a test message, pauses and resumes alerts, and disconnects', async () => {
    const user = userEvent.setup();
    let linked = true;
    let notificationsEnabled = true;
    const requests: Array<{ method: string; url: string; body?: unknown }> = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      const body =
        typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ method, url, body });

      if (url === '/api/telegram/status' && method === 'GET') {
        return Promise.resolve(
          jsonResponse(
            makeStatus({
              linked,
              notifications_enabled: notificationsEnabled,
              telegram_username: linked ? 'api_tester' : null,
              linked_at: linked ? '2026-12-17T10:00:00Z' : null,
            }),
          ),
        );
      }
      if (url === '/api/telegram/test' && method === 'POST') {
        return Promise.resolve(jsonResponse(null, 204, 'No Content'));
      }
      if (url === '/api/telegram/notifications' && method === 'PATCH') {
        notificationsEnabled = Boolean(body?.enabled);
        return Promise.resolve(
          jsonResponse(
            makeStatus({
              linked: true,
              notifications_enabled: notificationsEnabled,
              telegram_username: 'api_tester',
              linked_at: '2026-12-17T10:00:00Z',
            }),
          ),
        );
      }
      if (url === '/api/telegram/link' && method === 'DELETE') {
        linked = false;
        notificationsEnabled = false;
        return Promise.resolve(jsonResponse(null, 204, 'No Content'));
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<SettingsPageView />);

    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('@api_tester')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send test message' }));
    expect(
      await screen.findByText('Test message sent to Telegram.'),
    ).toBeInTheDocument();
    expect(
      requests.some(
        (request) =>
          request.method === 'POST' && request.url === '/api/telegram/test',
      ),
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Pause alerts' }));
    expect(
      await screen.findByText('Telegram alerts are paused.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Alerts are paused for this chat/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Resume alerts' }),
    ).toBeInTheDocument();
    expect(
      requests.some(
        (request) =>
          request.method === 'PATCH' &&
          request.url === '/api/telegram/notifications' &&
          JSON.stringify(request.body) === JSON.stringify({ enabled: false }),
      ),
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Resume alerts' }));
    expect(
      await screen.findByText('Telegram alerts are active again.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Pause alerts' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Disconnect' }));
    await waitFor(() => {
      expect(screen.getByText('Not connected')).toBeInTheDocument();
    });
    expect(
      await screen.findByText('Telegram disconnected from IncidentFlow.'),
    ).toBeInTheDocument();
    expect(
      requests.some(
        (request) =>
          request.method === 'DELETE' && request.url === '/api/telegram/link',
      ),
    ).toBe(true);
  });

  it('shows mutation and query errors with retry', async () => {
    const user = userEvent.setup();
    let statusCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url === '/api/telegram/status' && method === 'GET') {
        statusCalls += 1;
        if (statusCalls === 1) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        return Promise.resolve(
          jsonResponse(
            makeStatus({
              linked: true,
              notifications_enabled: true,
              telegram_username: 'api_tester',
              linked_at: '2026-12-17T10:00:00Z',
            }),
          ),
        );
      }
      if (url === '/api/telegram/test' && method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              detail:
                'Telegram rejected the test message. The bot may have been blocked or the chat may no longer exist.',
            },
            502,
            'Bad Gateway',
          ),
        );
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<SettingsPageView />);

    expect(
      await screen.findByText("Couldn't load Telegram settings"),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unable to reach the server. Please try again.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Connected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send test message' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Telegram rejected the test message. The bot may have been blocked or the chat may no longer exist.',
    );
  });
});
