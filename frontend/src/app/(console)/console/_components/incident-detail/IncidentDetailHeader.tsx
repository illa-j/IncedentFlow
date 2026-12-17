import { memo } from 'react';
import Link from 'next/link';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
} from '@/shared/features/incidents/components/IncidentBadges';
import type { IncidentDetail } from '@/shared/features/incidents/schemas';
import { formatDateTime } from '@/shared/lib/format';
import { BackToIncidentsLink } from './BackToIncidentsLink';

export const IncidentDetailHeader = memo(function IncidentDetailHeader({
  incident,
}: {
  readonly incident: IncidentDetail;
}) {
  return (
    <div>
      <BackToIncidentsLink />

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <h1 className="break-words text-balance text-[clamp(1.9rem,3vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
          {incident.title}
        </h1>
        <IncidentSeverityBadge severity={incident.severity} />
        <IncidentStatusBadge status={incident.status} />
      </div>

      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[12px] text-zinc-400">
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
            Monitor
          </dt>
          <dd className="mt-0.5">
            <Link
              href={`/console/monitors/${incident.monitor_id}`}
              className="focus-ring rounded-sm font-medium text-indigo-300 hover:text-indigo-200"
            >
              {incident.monitor_name}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
            Started
          </dt>
          <dd className="mt-0.5 font-mono text-[11.5px] text-zinc-300">
            {formatDateTime(incident.started_at)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
            {incident.resolved_at ? 'Resolved' : 'Status'}
          </dt>
          <dd className="mt-0.5 font-mono text-[11.5px] text-zinc-300">
            {incident.resolved_at
              ? formatDateTime(incident.resolved_at)
              : 'Ongoing'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
            Source
          </dt>
          <dd className="mt-0.5 text-[11.5px] text-zinc-300">
            {incident.source === 'probe' ? 'Automatic probe' : 'Manual'}
          </dd>
        </div>
      </dl>
    </div>
  );
});
