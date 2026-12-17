'use client';

import { memo } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
} from '@/shared/features/incidents/components/IncidentBadges';
import { useIncidents } from '@/shared/features/incidents/hooks';
import { formatDateTime } from '@/shared/lib/format';

export const MonitorIncidentsSection = memo(function MonitorIncidentsSection({
  monitorId,
}: {
  readonly monitorId: string;
}) {
  const incidentsQuery = useIncidents({ monitorId });
  const incidents = incidentsQuery.data ?? [];

  return (
    <section aria-labelledby="monitor-incidents-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="monitor-incidents-heading"
            className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
          >
            Recent incidents
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-zinc-400">
            Incidents linked to this monitor.
          </p>
        </div>
        <Link
          href="/console/incidents"
          className="focus-ring rounded-sm text-[12.5px] font-medium text-indigo-300 hover:text-indigo-200"
        >
          All incidents
        </Link>
      </div>

      <div className="mt-4">
        {incidentsQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : incidentsQuery.isError ? (
          <ErrorState
            title="Couldn't load incidents"
            message={
              incidentsQuery.error instanceof Error
                ? incidentsQuery.error.message
                : 'Unable to load incidents for this monitor.'
            }
            onRetry={() => void incidentsQuery.refetch()}
          />
        ) : incidents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
            No incidents recorded for this monitor.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {incidents.slice(0, 5).map((incident) => (
              <li key={incident.id}>
                <Link
                  href={`/console/incidents/${incident.id}`}
                  className="focus-ring group flex flex-col gap-2 rounded-2xl border border-zinc-800/80 bg-[#111114] px-4 py-3.5 transition-colors hover:border-zinc-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-zinc-100 group-hover:text-indigo-100">
                        {incident.title}
                      </span>
                      <IncidentSeverityBadge severity={incident.severity} />
                      <IncidentStatusBadge status={incident.status} />
                    </span>
                    <span className="mt-1 block font-mono text-[10.5px] text-zinc-400">
                      Started {formatDateTime(incident.started_at)}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    size={15}
                    strokeWidth={1.9}
                    className="hidden shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-300 sm:block"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
});
