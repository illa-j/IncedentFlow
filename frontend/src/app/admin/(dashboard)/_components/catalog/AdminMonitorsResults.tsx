'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminMonitors } from '@/shared/features/admin/hooks';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminMonitorsTable } from './AdminMonitorsTable';

export const AdminMonitorsResults = memo(function AdminMonitorsResults({
  search,
}: {
  readonly search: string;
}) {
  const query = useAdminMonitors({ limit: 100, search: search || undefined });
  const items = query.data?.items ?? [];

  if (query.isPending) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load monitors"
        message="Unable to load monitors."
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (items.length === 0) {
    return <AdminEmptyState message="No monitors found." />;
  }

  return <AdminMonitorsTable monitors={items} />;
});
