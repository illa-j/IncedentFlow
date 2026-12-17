import { memo } from 'react';
import Link from 'next/link';
import { Loader2, Unlink } from 'lucide-react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { MonitorStatusBadge } from '@/shared/features/monitors/components/MonitorStatusBadge';
import type { Monitor } from '@/shared/features/monitors/schemas';
import { formatUptime } from '@/shared/lib/format';

interface StatusPageMonitorsListProps {
  readonly attachedMonitors: readonly Monitor[];
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly isDetaching: boolean;
  readonly onRetry: () => void;
  readonly onDetach: (monitorId: string) => void;
}

export const StatusPageMonitorsList = memo(function StatusPageMonitorsList({
  attachedMonitors,
  isPending,
  isError,
  error,
  isDetaching,
  onRetry,
  onDetach,
}: StatusPageMonitorsListProps) {
  if (isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Couldn't load monitors"
        message={
          error instanceof Error
            ? error.message
            : 'Unable to load your monitors.'
        }
        onRetry={onRetry}
      />
    );
  }

  if (attachedMonitors.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
        No monitors attached yet. Add at least one so visitors see uptime and
        incident updates.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-800/70">
      {attachedMonitors.map((monitor) => (
        <li
          key={monitor.id}
          className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/console/monitors/${monitor.id}`}
                className="focus-ring truncate rounded-sm text-[13.5px] font-medium text-zinc-100 hover:text-indigo-200"
              >
                {monitor.name}
              </Link>
              <MonitorStatusBadge status={monitor.status} />
            </div>
            <p className="mt-1 font-mono text-[10.5px] text-zinc-400">
              uptime 24h {formatUptime(monitor.uptime_24h)} · uptime 90d{' '}
              {formatUptime(monitor.uptime_90d)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDetach(monitor.id)}
            disabled={isDetaching}
            className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0b0b0e] px-3 text-[12px] font-medium text-zinc-300 transition-colors hover:border-rose-400/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDetaching ? (
              <Loader2
                aria-hidden="true"
                size={13}
                strokeWidth={2}
                className="animate-spin"
              />
            ) : (
              <Unlink aria-hidden="true" size={13} strokeWidth={2} />
            )}
            Detach
          </button>
        </li>
      ))}
    </ul>
  );
});
