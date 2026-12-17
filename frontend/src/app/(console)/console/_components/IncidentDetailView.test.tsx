import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IncidentDetailView } from './IncidentDetailView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const baseIncident = {
  id: 'incident-1',
  monitor_id: 'monitor-1',
  monitor_name: 'Production API',
  title: 'Production API is down',
  severity: 'major',
  status: 'investigating',
  source: 'probe',
  started_at: '2026-12-17T10:00:00Z',
  resolved_at: null,
  created_at: '2026-12-17T10:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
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
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('IncidentDetailView', () => {
  it('updates the detail from the POST response without refetching it', async () => {
    const user = userEvent.setup();
    const requests: Array<{ method: string; url: string }> = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      requests.push({ method, url });

      if (url === '/api/incidents/incident-1' && method === 'GET') {
        return Promise.resolve(jsonResponse(baseIncident));
      }
      if (url === '/api/incidents/incident-1/updates' && method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              ...baseIncident,
              status: 'identified',
              updates: [
                ...baseIncident.updates,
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
            },
            201,
            'Created',
          ),
        );
      }
      throw new Error(`Unexpected request ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<IncidentDetailView incidentId="incident-1" />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Production API is down',
      }),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText('Message'),
      'Database failover complete.',
    );
    await user.selectOptions(screen.getByLabelText('New status'), 'identified');
    await user.click(screen.getByRole('button', { name: 'Post update' }));

    expect(await screen.findByText('Incident updated.')).toBeInTheDocument();
    expect(
      await screen.findByText('Database failover complete.'),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(requests).toEqual([
        { method: 'GET', url: '/api/incidents/incident-1' },
        { method: 'POST', url: '/api/incidents/incident-1/updates' },
      ]);
    });
  });
});
