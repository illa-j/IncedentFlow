'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminIncidents } from '@/shared/features/admin/hooks';
import { AdminEmptyState } from '../../../_components/AdminEmptyState';
import { AdminIncidentsTable } from './AdminIncidentsTable';

export const AdminIncidentsResults = memo(function AdminIncidentsResults({
  search,
}: {
  readonly search: string;
}) {
  const query = useAdminIncidents({ limit: 100, search: search || undefined });
  const items = query.data?.items ?? [];

  if (query.isPending) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load incidents"
        message="Unable to load incidents."
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (items.length === 0) {
    return <AdminEmptyState message="No incidents found." />;
  }

  return <AdminIncidentsTable incidents={items} />;
});
