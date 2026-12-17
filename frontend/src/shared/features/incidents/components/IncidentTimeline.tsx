import { formatDateTime } from '@/shared/lib/format';
import type { IncidentUpdate } from '../schemas';
import { incidentStatusLabel } from './IncidentBadges';

interface IncidentTimelineProps {
  readonly updates: readonly IncidentUpdate[];
}

function authorLabel(update: IncidentUpdate): string {
  if (update.author_type === 'system') return 'System';
  if (update.author_type === 'admin') return 'Admin';
  return 'You';
}

export function IncidentTimeline({ updates }: IncidentTimelineProps) {
  if (updates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] text-zinc-400">
        No timeline updates yet.
      </p>
    );
  }

  return (
    <ol className="space-y-3">
      {updates.map((update) => (
        <li
          key={update.id}
          className="rounded-xl border border-zinc-800/80 bg-[#111114] px-4 py-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
              <span className="font-medium text-zinc-300">
                {authorLabel(update)}
              </span>
              {update.status ? (
                <span className="rounded-full border border-zinc-700/80 bg-zinc-900/60 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-zinc-300">
                  {incidentStatusLabel(update.status)}
                </span>
              ) : null}
            </div>
            <time
              dateTime={update.created_at ?? undefined}
              className="font-mono text-[10.5px] text-zinc-400"
            >
              {formatDateTime(update.created_at)}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-6 text-zinc-200">
            {update.message}
          </p>
        </li>
      ))}
    </ol>
  );
}
