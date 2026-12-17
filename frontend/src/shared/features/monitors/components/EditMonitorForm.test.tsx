import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditMonitorForm } from './EditMonitorForm';
import type { Monitor } from '../schemas';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const monitor: Monitor = {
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('EditMonitorForm', () => {
  it('prefills values and submits a PATCH with updated fields', async () => {
    const user = userEvent.setup();
    document.cookie = 'csrf_token=edit-csrf; path=/';
    const updated = {
      ...monitor,
      name: 'Production API v2',
      url: 'https://api.example.com/ready',
      interval_seconds: 120,
      is_active: false,
    };
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(jsonResponse(updated, 200));
    });
    vi.stubGlobal('fetch', fetchMock);
    const onUpdated = vi.fn();
    renderWithQuery(
      <EditMonitorForm
        monitor={monitor}
        onCancel={vi.fn()}
        onUpdated={onUpdated}
      />,
    );

    const nameInput = screen.getByLabelText('Name');
    expect(nameInput).toHaveValue('Production API');
    expect(screen.getByLabelText('URL')).toHaveValue(
      'https://api.example.com/health',
    );
    expect(screen.getByLabelText('Check interval')).toHaveValue('60');
    expect(screen.getByLabelText('Timeout (seconds)')).toHaveValue(10);
    expect(screen.getByLabelText('Failure threshold')).toHaveValue(2);
    expect(
      screen.getByRole('checkbox', { name: /Monitoring active/i }),
    ).toBeChecked();

    await user.clear(nameInput);
    await user.type(nameInput, 'Production API v2');
    const urlInput = screen.getByLabelText('URL');
    await user.clear(urlInput);
    await user.type(urlInput, 'https://api.example.com/ready');
    await user.selectOptions(screen.getByLabelText('Check interval'), '120');
    await user.click(
      screen.getByRole('checkbox', { name: /Monitoring active/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledWith(updated);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/monitors/monitor-1');
    expect(init).toMatchObject({ method: 'PATCH', credentials: 'include' });
    const headers = init?.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('edit-csrf');
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      name: 'Production API v2',
      url: 'https://api.example.com/ready',
      expected_status: 200,
      interval_seconds: 120,
      timeout_seconds: 10,
      failure_threshold: 2,
      is_active: false,
    });
  });

  it('validates required fields before sending a request', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(
      <EditMonitorForm
        monitor={monitor}
        onCancel={vi.fn()}
        onUpdated={vi.fn()}
      />,
    );

    await user.clear(screen.getByLabelText('Name'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps backend validation errors to fields and shows the server error', async () => {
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
    renderWithQuery(
      <EditMonitorForm
        monitor={monitor}
        onCancel={vi.fn()}
        onUpdated={vi.fn()}
      />,
    );

    const urlInput = screen.getByLabelText('URL');
    await user.clear(urlInput);
    await user.type(urlInput, 'http://127.0.0.1/admin');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('URL target must be a public internet host.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Invalid monitor URL')).toBeInTheDocument();
    expect(urlInput).toHaveAttribute('aria-invalid', 'true');
  });
});
