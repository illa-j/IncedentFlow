'use client';

import { memo } from 'react';
import { Plus, Radar, RefreshCw, SearchX } from 'lucide-react';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { MonitorTable } from '@/shared/features/monitors/components/MonitorTable';
import {
  useMonitorFilters,
  useMonitors,
} from '@/shared/features/monitors/hooks';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';

export const MonitorsListSection = memo(function MonitorsListSection() {
  const { filters, isFiltered, reset } = useMonitorFilters();
  const query = useMonitors(filters);
  const openCreateMonitor = useWorkspaceStore(
    (state) => state.openCreateMonitor,
  );

  return (
    <section
      aria-label="Monitor list"
      aria-busy={query.isFetching || undefined}
      className="mt-4"
    >
      {query.isPending ? (
        <div className="space-y-3">
          <span className="sr-only">Loading monitors…</span>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : query.isError ? (
        <ErrorState
          title="Couldn't load monitors"
          message={
            query.error instanceof Error
              ? query.error.message
              : 'Unable to load monitors. Please try again.'
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.data.length === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={SearchX}
            title="No monitors match your filters."
            description="Try a different search term or status filter to find the monitor you are looking for."
            action={
              <button
                type="button"
                onClick={reset}
                className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium"
              >
                <RefreshCw aria-hidden="true" size={14} strokeWidth={2} />
                Reset filters
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={Radar}
            title="No monitors yet."
            description="Add your first HTTP endpoint and IncidentFlow will start checking it right away."
            action={
              <button
                type="button"
                onClick={openCreateMonitor}
                className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium"
              >
                <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
                Add monitor
              </button>
            }
          />
        )
      ) : (
        <>
          {query.isFetching ? (
            <p
              role="status"
              className="mb-2 flex items-center justify-end gap-1.5 font-mono text-[10.5px] text-zinc-400"
            >
              <RefreshCw
                aria-hidden="true"
                size={11}
                strokeWidth={2}
                className="animate-spin"
              />
              Updating…
            </p>
          ) : null}
          <MonitorTable monitors={query.data} />
        </>
      )}
    </section>
  );
});
