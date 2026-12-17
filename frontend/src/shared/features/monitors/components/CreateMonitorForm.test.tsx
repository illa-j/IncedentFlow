import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateMonitorForm } from './CreateMonitorForm';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const createdMonitor = {
  id: 'monitor-1',
  name: 'Production API',
  url: 'https://api.example.com/health',
  method: 'GET',
  expected_status: 200,
  interval_seconds: 60,
  timeout_seconds: 10,
  is_active: true,
  status: 'pending',
  consecutive_failures: 0,
  failure_threshold: 2,
  last_status_code: null,
  last_latency_ms: null,
  last_error: null,
  last_checked_at: null,
  next_check_at: '2026-12-17T10:00:00Z',
  created_at: '2026-12-17T10:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
  uptime_24h: null,
  uptime_90d: null,
  avg_latency_ms: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('CreateMonitorForm', () => {
  it('validates required fields with accessible error wiring', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(<CreateMonitorForm onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Create monitor' }));

    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByText('URL is required.')).toBeInTheDocument();
    const nameInput = screen.getByLabelText('Name');
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-describedby', 'monitor-name-error');
    expect(screen.getByLabelText('URL')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits the form with POST and shows a success state', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=form-csrf; path=/';
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(jsonResponse(createdMonitor, 201, 'Created'));
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(<CreateMonitorForm onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Production API');
    await user.type(
      screen.getByLabelText('URL'),
      'https://api.example.com/health',
    );
    await user.click(screen.getByRole('button', { name: 'Create monitor' }));

    expect(await screen.findByText('Monitor created.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open monitor' })).toHaveAttribute(
      'href',
      '/console/monitors/monitor-1',
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/monitors');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    const headers = init?.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('form-csrf');
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      name: 'Production API',
      url: 'https://api.example.com/health',
      expected_status: 200,
      interval_seconds: 60,
      timeout_seconds: 10,
      failure_threshold: 2,
    });
  });

  it('shows a readable summary when the backend field error matches the detail', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        jsonResponse(
          {
            detail: 'URL target must be a public internet host.',
            errors: [
              {
                field: 'url',
                message: 'URL target must be a public internet host.',
              },
            ],
          },
          422,
          'Unprocessable Entity',
        ),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(<CreateMonitorForm onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Local');
    await user.type(screen.getByLabelText('URL'), 'http://localhost');
    await user.click(screen.getByRole('button', { name: 'Create monitor' }));

    expect(
      await screen.findByText('URL target must be a public internet host.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Could not create monitor. Please fix the highlighted field and try again.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Request failed (400).')).not.toBeInTheDocument();
  });

  it('maps backend validation errors to form fields and shows server error', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(
        jsonResponse(
          {
            detail: 'Invalid monitor URL',
            errors: [
              {
                field: 'url',
                message: 'URL target must be a public internet host.',
              },
            ],
          },
          422,
          'Unprocessable Entity',
        ),
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(<CreateMonitorForm onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Local');
    await user.type(screen.getByLabelText('URL'), 'http://127.0.0.1/admin');
    await user.click(screen.getByRole('button', { name: 'Create monitor' }));

    expect(
      await screen.findByText('URL target must be a public internet host.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Invalid monitor URL')).toBeInTheDocument();
    expect(screen.getByLabelText('URL')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await waitFor(() => {
      expect(screen.queryByText('Monitor created.')).not.toBeInTheDocument();
    });
  });
});
