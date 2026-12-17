'use client';

import { useCallback, useState } from 'react';
import { AdminNotice } from '../../../_components/AdminNotice';
import { useAdminSession } from '@/shared/features/admin/context';
import {
  useAdminUser,
  useDeleteAdminUser,
  useUpdateAdminUser,
} from '@/shared/features/admin/hooks';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminUserBlockSheet } from './AdminUserBlockSheet';
import { AdminUserDeleteSheet } from './AdminUserDeleteSheet';
import { AdminUserProfileCard } from './AdminUserProfileCard';
import { AdminUserSubscriptionCard } from './AdminUserSubscriptionCard';
import { AdminUserDetailError } from './user-detail/AdminUserDetailError';
import { AdminUserDetailHeader } from './user-detail/AdminUserDetailHeader';
import { AdminUserDetailLoading } from './user-detail/AdminUserDetailLoading';
import { AdminUserPaymentsSection } from './user-detail/AdminUserPaymentsSection';

export function AdminUserDetailView({ userId }: { readonly userId: string }) {
  const admin = useAdminSession();
  const query = useAdminUser(userId);
  const updateMutation = useUpdateAdminUser();
  const deleteMutation = useDeleteAdminUser();
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const user = query.data;

  useDocumentTitle(
    user ? `${user.first_name} — Admin — IncidentFlow` : 'User — Admin',
  );

  const closeBlockSheet = useCallback(() => {
    setActionError(null);
    setTarget(null);
  }, []);

  const closeDeleteSheet = useCallback(() => {
    setActionError(null);
    setDeleteOpen(false);
  }, []);

  if (query.isPending) {
    return <AdminUserDetailLoading />;
  }

  if (query.isError || !user) {
    return (
      <AdminUserDetailError
        message={
          query.error instanceof Error
            ? query.error.message
            : 'Unable to load this user.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  const confirmBlock = async () => {
    if (!target) return;
    setActionError(null);
    try {
      await updateMutation.mutateAsync({
        id: target.id,
        payload: { is_blocked: !target.is_blocked },
      });
      setNotice(target.is_blocked ? 'User unblocked.' : 'User blocked.');
      setTarget(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update user.',
      );
    }
  };

  const confirmDelete = async () => {
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(user.id);
      setNotice('User deleted.');
      setDeleteOpen(false);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete user.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <AdminUserDetailHeader
        isOwner={admin.is_owner}
        isBlocked={user.is_blocked}
        blockPending={updateMutation.isPending}
        onBlock={() => setTarget(user)}
        onDelete={() => setDeleteOpen(true)}
      />

      {notice ? <AdminNotice tone="success" message={notice} /> : null}
      {actionError && !target && !deleteOpen ? (
        <AdminNotice tone="danger" message={actionError} />
      ) : null}

      <AdminUserProfileCard user={user} />
      <AdminUserSubscriptionCard user={user} />
      <AdminUserPaymentsSection userId={user.id} />

      {target ? (
        <AdminUserBlockSheet
          variant="detail"
          user={target}
          pending={updateMutation.isPending}
          error={actionError}
          onClose={closeBlockSheet}
          onConfirm={() => void confirmBlock()}
        />
      ) : null}

      {deleteOpen ? (
        <AdminUserDeleteSheet
          variant="detail"
          user={user}
          pending={deleteMutation.isPending}
          error={actionError}
          onClose={closeDeleteSheet}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
