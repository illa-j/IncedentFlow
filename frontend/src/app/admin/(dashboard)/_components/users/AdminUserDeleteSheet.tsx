'use client';

import type { AdminUser } from '@/shared/features/admin/schemas';
import { AdminConfirmSheet } from '../../../_components/AdminConfirmSheet';

interface AdminUserDeleteSheetProps {
  readonly user: AdminUser;
  readonly pending: boolean;
  readonly error: string | null;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly variant?: 'list' | 'detail';
}

export function AdminUserDeleteSheet({
  user,
  pending,
  error,
  onClose,
  onConfirm,
  variant = 'list',
}: AdminUserDeleteSheetProps) {
  return (
    <AdminConfirmSheet
      open
      title="Delete user"
      description={
        variant === 'detail'
          ? 'This permanently removes the account and all owned data.'
          : 'This permanently removes the account and all owned monitors, incidents, status pages and billing records.'
      }
      confirmLabel="Delete user"
      pending={pending}
      error={error}
      danger
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p className="text-[13px] text-zinc-300">
        {user.first_name}
        {variant === 'list' ? ` ${user.last_name ?? ''}` : null}
      </p>
    </AdminConfirmSheet>
  );
}
