'use client';

import type { AdminUser } from '@/shared/features/admin/schemas';
import { AdminConfirmSheet } from '../../../_components/AdminConfirmSheet';

interface AdminUserBlockSheetProps {
  readonly user: AdminUser;
  readonly pending: boolean;
  readonly error: string | null;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly variant?: 'list' | 'detail';
}

function descriptionFor(user: AdminUser, variant: 'list' | 'detail'): string {
  if (variant === 'detail') {
    return user.is_blocked
      ? 'Restores access for this account.'
      : 'Revokes active user sessions immediately and prevents sign-in.';
  }
  return user.is_blocked
    ? 'This restores access for the selected account.'
    : 'Blocking revokes the user sessions immediately and prevents sign-in.';
}

export function AdminUserBlockSheet({
  user,
  pending,
  error,
  onClose,
  onConfirm,
  variant = 'list',
}: AdminUserBlockSheetProps) {
  const label = user.is_blocked ? 'Unblock user' : 'Block user';

  return (
    <AdminConfirmSheet
      open
      title={label}
      description={descriptionFor(user, variant)}
      confirmLabel={label}
      pending={pending}
      error={error}
      danger={!user.is_blocked}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p className="text-[13px] text-zinc-300">
        {user.first_name} {variant === 'list' ? (user.last_name ?? '') : null}
        {variant === 'list' ? (
          <>
            {' '}
            <span className="font-mono text-[11px] text-zinc-400">
              {user.username ? `@${user.username}` : ''}
            </span>
          </>
        ) : null}
      </p>
    </AdminConfirmSheet>
  );
}
