import { Profiler } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminChangePasswordForm } from './AdminChangePasswordForm';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
});

describe('AdminChangePasswordForm', () => {
  it('does not re-render the form block while typing', async () => {
    const ui = userEvent.setup();
    const onRender = vi.fn();
    renderWithQuery(
      <Profiler id="admin-change-password" onRender={onRender}>
        <AdminChangePasswordForm />
      </Profiler>,
    );
    onRender.mockClear();

    await ui.type(screen.getByLabelText('Target username'), 'admin');
    await ui.type(screen.getByLabelText('Current password'), 'OldPass12');
    await ui.type(screen.getByLabelText('New password'), 'NewPass123');

    expect(onRender).not.toHaveBeenCalled();
  });

  it('validates fields and submits the password change', async () => {
    const ui = userEvent.setup();
    document.cookie = 'csrf_token=admin-csrf; path=/';
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve(
        jsonResponse({ message: 'Password changed successfully' }),
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithQuery(<AdminChangePasswordForm />);

    await ui.click(screen.getByRole('button', { name: 'Change password' }));
    expect(
      await screen.findByText(
        'Current password must be at least 8 characters.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('New password must be at least 8 characters.'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await ui.type(screen.getByLabelText('Target username'), 'admin');
    await ui.type(screen.getByLabelText('Current password'), 'OldPass12');
    await ui.type(screen.getByLabelText('New password'), 'NewPass123');
    await ui.click(screen.getByRole('button', { name: 'Change password' }));

    expect(
      await screen.findByText('Password changed successfully.'),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/admin/change-password/');
    expect(init).toMatchObject({ method: 'PATCH', credentials: 'include' });
    const headers = init?.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('admin-csrf');
    expect(JSON.parse(String(init?.body))).toEqual({
      username: 'admin',
      old_password: 'OldPass12',
      new_password: 'NewPass123',
    });
    await waitFor(() => {
      expect(screen.getByLabelText('Current password')).toHaveValue('');
      expect(screen.getByLabelText('New password')).toHaveValue('');
    });
  });
});
