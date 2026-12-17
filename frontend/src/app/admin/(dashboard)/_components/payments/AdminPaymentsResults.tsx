'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { useAdminPayments } from '@/shared/features/admin/hooks';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminListSkeleton } from '../../../_components/AdminListSkeleton';
import { AdminPagination } from '../../../_components/AdminPagination';
import type { AdminPaymentsFilterValues } from './AdminPaymentsFilters';
import { AdminPaymentsTable } from './AdminPaymentsTable';

const EMPTY_PAYMENTS: readonly AdminPayment[] = [];

interface AdminPaymentsResultsProps {
  readonly filters: AdminPaymentsFilterValues;
  readonly skip: number;
  readonly pageSize: number;
  readonly isOwner: boolean;
  readonly onView: (payment: AdminPayment) => void;
  readonly onRefund: (payment: AdminPayment) => void;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export const AdminPaymentsResults = memo(function AdminPaymentsResults({
  filters,
  skip,
  pageSize,
  isOwner,
  onView,
  onRefund,
  onPrevious,
  onNext,
}: AdminPaymentsResultsProps) {
  const query = useAdminPayments({
    skip,
    limit: pageSize,
    search: filters.search || undefined,
    status: filters.status || undefined,
    plan: (filters.plan || undefined) as 'pro' | 'team' | undefined,
  });
  const items = query.data?.items ?? EMPTY_PAYMENTS;
  const total = query.data?.total ?? 0;

  if (query.isPending) {
    return <AdminListSkeleton label="Loading payments…" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load payments"
        message={
          query.error instanceof Error
            ? query.error.message
            : 'Unable to load payments. Please try again.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (items.length === 0) {
    return <AdminEmptyState message="No payments match these filters." />;
  }

  return (
    <>
      <AdminPaymentsTable
        payments={items}
        isOwner={isOwner}
        onView={onView}
        onRefund={onRefund}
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
