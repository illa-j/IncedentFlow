import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OAuthForm, type OAuthFormMode } from './OAuthForm';

function renderForm(mode: OAuthFormMode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <OAuthForm mode={mode} />
    </QueryClientProvider>,
  );
}

function jsonResponse(
  body: unknown,
  status = 200,
  statusText = 'OK',
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    json: async () => body,
  } as Response;
}

const disabledConfig = {
  google_enabled: false,
  google_client_id: null,
  telegram_enabled: false,
  telegram_bot_username: null,
};

const signedInUser = {
  id: '0190f5d0-0000-7000-8000-000000000001',
  telegram_id: 123456789,
  google_email: 'alice@example.com',
  username: 'alice_user',
  first_name: 'Alice',
  last_name: 'Example',
  language_code: 'en',
  photo_url: null,
  is_blocked: false,
  registered_at: null,
  last_active_at: null,
  has_telegram: true,
  has_google: true,
};

afterEach(() => {
  document.cookie = 'cl_auth_hint=; Max-Age=0; path=/';
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('OAuthForm', () => {
  it('renders only Google and Telegram OAuth options on the sign-in page', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url === '/api/config')
        return Promise.resolve(jsonResponse(disabledConfig));
      if (url === '/api/users/me/') {
        return Promise.resolve(
          jsonResponse({ detail: 'Not authenticated' }, 401, 'Unauthorized'),
        );
      }
      return Promise.reject(new Error(`Unexpected request: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = renderForm('signin');

    expect(await screen.findByText('Welcome back.')).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Continue with Google' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Continue with Telegram' }),
    ).toBeDisabled();
    expect(
      screen.getByText('Google sign-in is not configured on this server.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Telegram sign-in is not configured on this server.'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('input')).toHaveLength(0);
    expect(container.querySelectorAll('form')).toHaveLength(0);
    expect(
      screen.getByRole('link', { name: 'Start for free' }),
    ).toHaveAttribute('href', '/signup');
  });

  it('shows the signed-in profile and signs out through the API', async () => {
    const user = userEvent.setup();
    document.cookie = 'cl_auth_hint=1; path=/';
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url === '/api/config')
        return Promise.resolve(jsonResponse(disabledConfig));
      if (url === '/api/users/me/')
        return Promise.resolve(jsonResponse(signedInUser));
      if (url === '/api/users/logout/') {
        return Promise.resolve(jsonResponse(null, 204, 'No Content'));
      }
      return Promise.reject(new Error(`Unexpected request: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderForm('signin');

    expect(await screen.findByText('alice@example.com')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Welcome back.' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(
      await screen.findByRole('button', { name: 'Continue with Google' }),
    ).toBeInTheDocument();
    const logoutCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === '/api/users/logout/',
    );
    expect(logoutCall).toBeDefined();
    expect(logoutCall?.[1]).toMatchObject({ method: 'POST' });
  });

  it('shows an error with retry when auth config cannot be loaded', async () => {
    const user = userEvent.setup();
    let configAttempts = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url === '/api/config') {
        configAttempts += 1;
        if (configAttempts === 1) {
          return Promise.reject(new Error('network down'));
        }
        return Promise.resolve(jsonResponse(disabledConfig));
      }
      if (url === '/api/users/me/') {
        return Promise.resolve(
          jsonResponse({ detail: 'Not authenticated' }, 401, 'Unauthorized'),
        );
      }
      return Promise.reject(new Error(`Unexpected request: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderForm('signup');

    expect(
      await screen.findByText('Unable to reach the server. Please try again.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('button', { name: 'Continue with Google' }),
    ).toBeInTheDocument();
    expect(configAttempts).toBe(2);
  });
});
