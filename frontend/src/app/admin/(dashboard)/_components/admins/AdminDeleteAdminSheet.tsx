'use client';

import type { Admin } from '@/shared/features/admin/schemas';
import { AdminConfirmSheet } from '../../../_components/AdminConfirmSheet';

interface AdminDeleteAdminSheetProps {
  readonly admin: Admin;
  readonly pending: boolean;
  readonly error: string | null;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}

export function AdminDeleteAdminSheet({
  admin,
  pending,
  error,
  onClose,
  onConfirm,
}: AdminDeleteAdminSheetProps) {
  return (
    <AdminConfirmSheet
      open
      title="Delete administrator"
      description="This account loses access to the admin panel immediately."
      confirmLabel="Delete administrator"
      pending={pending}
      error={error}
      danger
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p className="text-[13px] text-zinc-300">{admin.username}</p>
    </AdminConfirmSheet>
  );
}
