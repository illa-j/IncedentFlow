'use client';

import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminOverview } from '@/shared/features/admin/hooks';
import { AdminKpiGrid } from './AdminKpiGrid';

export function AdminOverviewKpis() {
  const overviewQuery = useAdminOverview();

  if (overviewQuery.isPending) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <span className="sr-only">Loading admin overview…</span>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <ErrorState
        title="Couldn't load overview"
        message={
          overviewQuery.error instanceof Error
            ? overviewQuery.error.message
            : 'Unable to load admin overview. Please try again.'
        }
        onRetry={() => void overviewQuery.refetch()}
      />
    );
  }

  return <AdminKpiGrid overview={overviewQuery.data} />;
}
