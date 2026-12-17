import { Profiler } from 'react';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminNav } from '@/app/admin/_components/admin-shell/AdminNav';
import { syncPathname } from './navigation-path-store';

beforeEach(() => {
  act(() => {
    syncPathname('/');
  });
});

describe('navigation pathname store', () => {
  it('updates active nav attributes without re-rendering the nav', () => {
    const onRender = vi.fn();

    render(
      <Profiler id="admin-nav" onRender={onRender}>
        <AdminNav isOwner />
      </Profiler>,
    );
    onRender.mockClear();

    act(() => {
      syncPathname('/admin/users');
    });
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(onRender).not.toHaveBeenCalled();

    act(() => {
      syncPathname('/admin/payments');
    });
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Users' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(onRender).not.toHaveBeenCalled();
  });
});
