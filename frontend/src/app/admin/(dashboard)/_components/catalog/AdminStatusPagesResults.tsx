'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminStatusPages } from '@/shared/features/admin/hooks';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminStatusPagesTable } from './AdminStatusPagesTable';

export const AdminStatusPagesResults = memo(function AdminStatusPagesResults({
  search,
}: {
  readonly search: string;
}) {
  const query = useAdminStatusPages({
    limit: 100,
    search: search || undefined,
  });
  const items = query.data?.items ?? [];

  if (query.isPending) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load status pages"
        message="Unable to load status pages."
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (items.length === 0) {
    return <AdminEmptyState message="No status pages found." />;
  }

  return <AdminStatusPagesTable pages={items} />;
});
