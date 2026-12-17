'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { useAdminUsers } from '@/shared/features/admin/hooks';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminListSkeleton } from '../../../_components/AdminListSkeleton';
import { AdminPagination } from '../../../_components/AdminPagination';
import type { AdminUsersFilterValues } from './AdminUsersFilters';
import { AdminUsersTable } from './AdminUsersTable';

const EMPTY_USERS: readonly AdminUser[] = [];

interface AdminUsersResultsProps {
  readonly filters: AdminUsersFilterValues;
  readonly skip: number;
  readonly pageSize: number;
  readonly isOwner: boolean;
  readonly pendingUserId: string | null;
  readonly onToggleBlock: (user: AdminUser) => void;
  readonly onDelete: (user: AdminUser) => void;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export const AdminUsersResults = memo(function AdminUsersResults({
  filters,
  skip,
  pageSize,
  isOwner,
  pendingUserId,
  onToggleBlock,
  onDelete,
  onPrevious,
  onNext,
}: AdminUsersResultsProps) {
  const query = useAdminUsers({
    skip,
    limit: pageSize,
    search: filters.search || undefined,
    is_blocked:
      filters.blocked === 'all' ? undefined : filters.blocked === 'blocked',
    sort_by: filters.sort,
    sort_order: filters.order,
  });
  const users = query.data?.items ?? EMPTY_USERS;
  const total = query.data?.total ?? 0;

  if (query.isPending) {
    return <AdminListSkeleton label="Loading users…" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load users"
        message={
          query.error instanceof Error
            ? query.error.message
            : 'Unable to load users. Please try again.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (users.length === 0) {
    return <AdminEmptyState message="No users match these filters." />;
  }

  return (
    <>
      <AdminUsersTable
        users={users}
        isOwner={isOwner}
        pendingUserId={pendingUserId}
        onToggleBlock={onToggleBlock}
        onDelete={onDelete}
      />
      <AdminPagination
        skip={skip}
        pageSize={pageSize}
        total={total}
        onPrevious={onPrevious}
        onNext={onNext}
      />
    </>
  );
});
