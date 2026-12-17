import { memo } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
} from '@/shared/features/incidents/components/IncidentBadges';
import type { Incident } from '@/shared/features/incidents/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const IncidentCard = memo(function IncidentCard({
  incident,
}: {
  readonly incident: Incident;
}) {
  return (
    <li>
      <article className="rounded-2xl border border-zinc-800/80 bg-[#111114] transition-colors hover:border-zinc-700">
        <Link
          href={`/console/incidents/${incident.id}`}
          className="focus-ring group block rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-[15px] font-medium tracking-[-0.01em] text-zinc-100 group-hover:text-indigo-100">
                {incident.title}
              </h2>
              <p className="mt-1 text-[12.5px] text-zinc-400">
                {incident.monitor_name}
              </p>
            </div>
            <ArrowUpRight
              aria-hidden="true"
              size={16}
              strokeWidth={1.9}
              className="mt-0.5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-300"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <IncidentSeverityBadge severity={incident.severity} />
            <IncidentStatusBadge status={incident.status} />
            <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-zinc-400">
              {incident.source === 'probe' ? 'Automatic probe' : 'Manual'}
            </span>
          </div>

          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-[10.5px] text-zinc-400">
            <div className="flex gap-1.5">
              <dt>Started</dt>
              <dd>{formatDateTime(incident.started_at)}</dd>
            </div>
            {incident.resolved_at ? (
              <div className="flex gap-1.5">
                <dt>Resolved</dt>
                <dd>{formatDateTime(incident.resolved_at)}</dd>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <dt>Status</dt>
                <dd>Ongoing</dd>
              </div>
            )}
          </dl>
        </Link>
      </article>
    </li>
  );
});
