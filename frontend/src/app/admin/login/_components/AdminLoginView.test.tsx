import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminLoginView } from './AdminLoginView';
import { jsonResponse, renderWithQuery } from '@/shared/test/test-utils';

const { pushMock, refreshMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

afterEach(() => {
  pushMock.mockReset();
  refreshMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AdminLoginView', () => {
  it('signs in and redirects to /admin', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe('/api/admin/login/');
      expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
      return Promise.resolve(jsonResponse(null, 204, 'No Content'));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithQuery(<AdminLoginView />);
    await user.type(screen.getByLabelText('Username'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: 'Sign in to admin' }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/admin');
    });
    expect(refreshMock).toHaveBeenCalled();
  });

  it('shows invalid credentials error', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonResponse({ detail: 'Invalid credentials' }, 401, 'Unauthorized'),
        ),
      ),
    );

    renderWithQuery(<AdminLoginView />);
    await user.type(screen.getByLabelText('Username'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Sign in to admin' }));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
