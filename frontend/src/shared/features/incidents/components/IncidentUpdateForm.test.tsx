import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IncidentUpdateForm } from './IncidentUpdateForm';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const updatedIncident = {
  id: 'incident-1',
  monitor_id: 'monitor-1',
  monitor_name: 'Production API',
  title: 'Production API is down',
  severity: 'major',
  status: 'identified',
  source: 'probe',
  started_at: '2026-12-17T10:00:00Z',
  resolved_at: null,
  created_at: '2026-12-17T10:00:00Z',
  updated_at: '2026-12-17T10:05:00Z',
  updates: [
    {
      id: 'update-1',
      incident_id: 'incident-1',
      status: 'investigating',
      message: 'Monitor detected as down: HTTP 503',
      author_type: 'system',
      author_id: null,
      created_at: '2026-12-17T10:00:00Z',
    },
    {
      id: 'update-2',
      incident_id: 'incident-1',
      status: 'identified',
      message: 'Database failover complete.',
      author_type: 'user',
      author_id: 'user-1',
      created_at: '2026-12-17T10:05:00Z',
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('IncidentUpdateForm', () => {
  it('requires either a message or a new status', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(
      <IncidentUpdateForm
        incidentId="incident-1"
        currentStatus="investigating"
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Post update' }));

    expect(
      await screen.findByText('Write an update or choose a new status.'),
    ).toBeInTheDocument();
    const message = screen.getByLabelText('Message');
    expect(message).toHaveAttribute('aria-invalid', 'true');
    expect(message).toHaveAttribute(
      'aria-describedby',
      'incident-update-message-error',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits a status update, resets the form and shows success', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(jsonResponse(updatedIncident, 201, 'Created'));
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(
      <IncidentUpdateForm
        incidentId="incident-1"
        currentStatus="investigating"
      />,
    );

    await user.type(
      screen.getByLabelText('Message'),
      'Database failover complete.',
    );
    await user.selectOptions(screen.getByLabelText('New status'), 'identified');
    await user.click(screen.getByRole('button', { name: 'Post update' }));

    expect(await screen.findByText('Incident updated.')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/incidents/incident-1/updates');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(JSON.parse(String(init?.body))).toEqual({
      message: 'Database failover complete.',
      status: 'identified',
    });
  });

  it('shows server errors without success state', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        jsonResponse(
          { detail: 'Incident is already resolved' },
          409,
          'Conflict',
        ),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(
      <IncidentUpdateForm incidentId="incident-1" currentStatus="resolved" />,
    );

    expect(screen.getByLabelText('New status')).toBeDisabled();
    await user.type(screen.getByLabelText('Message'), 'Postmortem note');
    await user.click(screen.getByRole('button', { name: 'Post update' }));

    expect(
      await screen.findByText('Incident is already resolved'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Incident updated.')).not.toBeInTheDocument();
    });
  });
});
