'use client';

import { memo } from 'react';
import { Clock3 } from 'lucide-react';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
} from '@/shared/features/incidents/components/IncidentBadges';
import type { PublicStatusIncident } from '@/shared/features/status-pages/schemas';
import { formatUtcDateTime } from '@/shared/lib/format';

export const PublicIncidentCard = memo(function PublicIncidentCard({
  incident,
}: {
  readonly incident: PublicStatusIncident;
}) {
  // Public updates do not expose an id, so build a content-based key and only
  // add an occurrence suffix when two updates are completely identical.
  const seenKeys = new Map<string, number>();
  const updates = incident.updates.map((update) => {
    const baseKey = `${update.created_at ?? 'update'}:${
      update.status ?? 'none'
    }:${update.message}`;
    const occurrence = seenKeys.get(baseKey) ?? 0;
    seenKeys.set(baseKey, occurrence + 1);
    return {
      update,
      key: occurrence === 0 ? baseKey : `${baseKey}:${occurrence}`,
    };
  });

  return (
    <li className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-[15px] font-semibold tracking-[-0.01em] text-zinc-50">
            {incident.title}
          </h3>
          <p className="mt-1 text-[12.5px] text-zinc-400">
            {incident.monitor_name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <IncidentSeverityBadge severity={incident.severity} />
          <IncidentStatusBadge status={incident.status} />
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 font-mono text-[10.5px] text-zinc-400">
        <Clock3 aria-hidden="true" size={12} strokeWidth={1.9} />
        Started {formatUtcDateTime(incident.started_at)}
      </p>
      {updates.length > 0 ? (
        <ol className="mt-4 space-y-3 border-l border-zinc-800 pl-4">
          {updates.map(({ update, key }) => (
            <li key={key} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[1.28rem] top-1.5 h-2 w-2 rounded-full border border-zinc-700 bg-zinc-500"
              />
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                <time dateTime={update.created_at ?? undefined}>
                  {formatUtcDateTime(update.created_at)}
                </time>
                {update.status ? (
                  <IncidentStatusBadge status={update.status} />
                ) : null}
              </div>
              <p className="mt-1 whitespace-pre-line break-words text-[12.5px] leading-5 text-zinc-300">
                {update.message}
              </p>
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
});
