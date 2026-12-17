import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminIncidentsView } from './AdminIncidentsView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const baseIncident = {
  id: 'incident-1',
  monitor_id: 'monitor-1',
  monitor_name: 'Production API',
  owner: {
    id: 'owner-1',
    username: 'owner',
    first_name: 'Owner',
  },
  severity: 'major',
  status: 'investigating',
  source: 'probe',
  started_at: '2026-12-18T10:00:00Z',
  resolved_at: null,
  acknowledged_at: null,
  created_at: '2026-12-18T10:00:00Z',
  updated_at: '2026-12-18T10:00:00Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AdminIncidentsView search', () => {
  it('shows a skeleton instead of the previous list and requests the new search once', async () => {
    const ui = userEvent.setup();
    const requests: string[] = [];
    let resolveSearch: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      requests.push(url);
      if (url === '/api/admin/incidents?skip=0&limit=100') {
        return Promise.resolve(
          jsonResponse({
            items: [{ ...baseIncident, title: 'Old incident' }],
            total: 1,
          }),
        );
      }
      if (url === '/api/admin/incidents?skip=0&limit=100&search=new') {
        return new Promise<Response>((resolve) => {
          resolveSearch = resolve;
        });
      }
      throw new Error(`Unexpected request ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<AdminIncidentsView />);
    expect(await screen.findByText('Old incident')).toBeInTheDocument();

    const input = screen.getByRole('searchbox', {
      name: 'Search incidents',
    });
    await ui.type(input, 'new');
    await ui.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(requests).toHaveLength(2);
    });
    expect(screen.queryByText('Old incident')).not.toBeInTheDocument();

    resolveSearch?.(
      jsonResponse({
        items: [{ ...baseIncident, id: 'incident-2', title: 'New incident' }],
        total: 1,
      }),
    );
    expect(await screen.findByText('New incident')).toBeInTheDocument();
    expect(requests).toEqual([
      '/api/admin/incidents?skip=0&limit=100',
      '/api/admin/incidents?skip=0&limit=100&search=new',
    ]);
  });
});
