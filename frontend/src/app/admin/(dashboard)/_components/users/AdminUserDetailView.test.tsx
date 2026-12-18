import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { AdminSessionProvider } from '@/shared/features/admin/context';
import { AdminUserDetailView } from './AdminUserDetailView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const admin = { id: 'admin-1', username: 'admin', is_owner: true };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AdminUserDetailView', () => {
  it('shows a single User not found heading for a missing user', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonResponse({ detail: 'User not found' }, 404, 'Not Found'),
        ),
      ),
    );

    renderWithQuery(
      <AdminSessionProvider admin={admin}>
        <AdminUserDetailView userId="missing-id" />
      </AdminSessionProvider>,
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'User not found',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('User not found')).toHaveLength(1);
  });
});
