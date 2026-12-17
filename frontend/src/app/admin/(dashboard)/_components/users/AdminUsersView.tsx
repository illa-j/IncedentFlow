'use client';

import { memo, useCallback, useState } from 'react';
import { AdminNotice } from '../../../_components/AdminNotice';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { useAdminSession } from '@/shared/features/admin/context';
import {
  useDeleteAdminUser,
  useUpdateAdminUser,
} from '@/shared/features/admin/hooks';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminUserBlockSheet } from './AdminUserBlockSheet';
import { AdminUserDeleteSheet } from './AdminUserDeleteSheet';
import {
  AdminUsersFilters,
  type AdminUsersFilterValues,
} from './AdminUsersFilters';
import { AdminUsersResults } from './AdminUsersResults';

const PAGE_SIZE = 20;
const INITIAL_FILTERS: AdminUsersFilterValues = {
  search: '',
  blocked: 'all',
  sort: 'created_at',
  order: 'desc',
};

interface AdminUsersSearchResultsProps {
  readonly isOwner: boolean;
  readonly pendingUserId: string | null;
  readonly onToggleBlock: (user: AdminUser) => void;
  readonly onDelete: (user: AdminUser) => void;
}

const AdminUsersSearchResults = memo(function AdminUsersSearchResults({
  isOwner,
  pendingUserId,
  onToggleBlock,
  onDelete,
}: AdminUsersSearchResultsProps) {
  const [filters, setFilters] =
    useState<AdminUsersFilterValues>(INITIAL_FILTERS);
  const [skip, setSkip] = useState(0);

  const handleApply = useCallback((values: AdminUsersFilterValues) => {
    setFilters(values);
    setSkip(0);
  }, []);

  const previousPage = useCallback(() => {
    setSkip((current) => Math.max(0, current - PAGE_SIZE));
  }, []);

  const nextPage = useCallback(() => {
    setSkip((current) => current + PAGE_SIZE);
  }, []);

  return (
    <>
      <div className="mt-6">
        <AdminUsersFilters onApply={handleApply} />
      </div>
      <div className="mt-4">
        <AdminUsersResults
          filters={filters}
          skip={skip}
          pageSize={PAGE_SIZE}
          isOwner={isOwner}
          pendingUserId={pendingUserId}
          onToggleBlock={onToggleBlock}
          onDelete={onDelete}
          onPrevious={previousPage}
          onNext={nextPage}
        />
      </div>
    </>
  );
});

export function AdminUsersView() {
  useDocumentTitle('Admin users — IncidentFlow');
  const admin = useAdminSession();
  const [blockTarget, setBlockTarget] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const updateMutation = useUpdateAdminUser();
  const deleteMutation = useDeleteAdminUser();
  const pendingUserId = updateMutation.isPending
    ? ((updateMutation.variables?.id as string | undefined) ?? null)
    : deleteMutation.isPending
      ? (deleteMutation.variables ?? null)
      : null;

  const closeBlockSheet = useCallback(() => {
    setActionError(null);
    setBlockTarget(null);
  }, []);

  const closeDeleteSheet = useCallback(() => {
    setActionError(null);
    setDeleteTarget(null);
  }, []);

  const confirmBlock = async () => {
    if (!blockTarget) return;
    setActionError(null);
    const nextBlocked = !blockTarget.is_blocked;
    try {
      await updateMutation.mutateAsync({
        id: blockTarget.id,
        payload: { is_blocked: nextBlocked },
      });
      setNotice(
        nextBlocked ? 'User blocked and sessions revoked.' : 'User unblocked.',
      );
      setBlockTarget(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update user.',
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setNotice('User deleted.');
      setDeleteTarget(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete user.',
      );
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Users"
        description="Search accounts, inspect plans and usage, and manage access."
      />

      {notice ? (
        <AdminNotice tone="success" message={notice} className="mt-5" />
      ) : null}
      {actionError ? (
        <AdminNotice tone="danger" message={actionError} className="mt-5" />
      ) : null}

      <AdminUsersSearchResults
        isOwner={admin.is_owner}
        pendingUserId={pendingUserId}
        onToggleBlock={setBlockTarget}
        onDelete={setDeleteTarget}
      />

      {blockTarget ? (
        <AdminUserBlockSheet
          user={blockTarget}
          pending={updateMutation.isPending}
          error={actionError}
          onClose={closeBlockSheet}
          onConfirm={() => void confirmBlock()}
        />
      ) : null}

      {deleteTarget ? (
        <AdminUserDeleteSheet
          user={deleteTarget}
          pending={deleteMutation.isPending}
          error={actionError}
          onClose={closeDeleteSheet}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
