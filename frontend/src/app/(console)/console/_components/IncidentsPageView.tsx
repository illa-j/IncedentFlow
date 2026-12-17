'use client';

import { useMemo, useState } from 'react';
import { useIncidents } from '@/shared/features/incidents/hooks';
import type { IncidentStatus } from '@/shared/features/incidents/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { IncidentsHeader } from './incidents-page/IncidentsHeader';
import { IncidentsListSection } from './incidents-page/IncidentsListSection';
import { IncidentsToolbar } from './incidents-page/IncidentsToolbar';

export function IncidentsPageView() {
  useDocumentTitle('Incidents — IncidentFlow');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>(
    'all',
  );

  const filters = useMemo(
    () => ({
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [statusFilter],
  );
  const query = useIncidents(filters);
  const incidents = query.data ?? [];
  const isFiltered = statusFilter !== 'all';
  const resetFilter = () => setStatusFilter('all');

  return (
    <div>
      <IncidentsHeader />
      <IncidentsToolbar
        statusFilter={statusFilter}
        isFiltered={isFiltered}
        onStatusChange={setStatusFilter}
        onReset={resetFilter}
      />
      <IncidentsListSection
        incidents={incidents}
        isPending={query.isPending}
        isError={query.isError}
        isFetching={query.isFetching}
        error={query.error}
        isFiltered={isFiltered}
        onRetry={() => void query.refetch()}
        onResetFilter={resetFilter}
      />
    </div>
  );
}
