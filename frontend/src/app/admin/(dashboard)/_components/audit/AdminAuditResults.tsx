'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { useAdminAudit } from '@/shared/features/admin/hooks';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminListSkeleton } from '../../../_components/AdminListSkeleton';
import { AdminPagination } from '../../../_components/AdminPagination';
import type { AdminAuditFilterValues } from './AdminAuditFilters';
import { AdminAuditTable } from './AdminAuditTable';

interface AdminAuditResultsProps {
  readonly filters: AdminAuditFilterValues;
  readonly skip: number;
  readonly pageSize: number;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export const AdminAuditResults = memo(function AdminAuditResults({
  filters,
  skip,
  pageSize,
  onPrevious,
  onNext,
}: AdminAuditResultsProps) {
  const query = useAdminAudit({
    skip,
    limit: pageSize,
    admin_username: filters.admin_username || undefined,
    action: filters.action || undefined,
    target_type: filters.target_type || undefined,
  });
  const entries = query.data?.items ?? [];
  const total = query.data?.total ?? 0;

  if (query.isPending) {
    return <AdminListSkeleton label="Loading audit log…" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load audit log"
        message={
          query.error instanceof Error
            ? query.error.message
            : 'Unable to load audit records.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (entries.length === 0) {
    return <AdminEmptyState message="No audit entries match these filters." />;
  }

  return (
    <>
      <AdminAuditTable entries={entries} />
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
