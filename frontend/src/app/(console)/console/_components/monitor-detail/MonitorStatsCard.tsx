'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useMonitorStats } from '@/shared/features/monitors/hooks';
import type { MonitorRange } from '@/shared/features/monitors/schemas';
import {
  formatDateTime,
  formatLatency,
  formatUptime,
} from '@/shared/lib/format';

interface MonitorStatsCardProps {
  readonly monitorId: string;
  readonly range: MonitorRange;
}

export const MonitorStatsCard = memo(function MonitorStatsCard({
  monitorId,
  range,
}: MonitorStatsCardProps) {
  const statsQuery = useMonitorStats(monitorId, range);
  const stats = statsQuery.data;

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5">
      <h3 className="text-[14px] font-medium text-zinc-100">Uptime summary</h3>
      {statsQuery.isPending ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : statsQuery.isError ? (
        <div className="mt-4">
          <ErrorState
            title="Couldn't load stats"
            message={
              statsQuery.error instanceof Error
                ? statsQuery.error.message
                : 'Unable to load stats for this range.'
            }
            onRetry={() => void statsQuery.refetch()}
          />
        </div>
      ) : !stats || stats.points.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
          No check history for this range yet.
        </p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
                Uptime
              </dt>
              <dd className="mt-1 font-mono text-[22px] text-zinc-50">
                {formatUptime(stats.uptime_percent)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
                Avg latency
              </dt>
              <dd className="mt-1 font-mono text-[22px] text-zinc-50">
                {formatLatency(stats.avg_latency_ms)}
              </dd>
            </div>
          </dl>
          <ul className="mt-5 space-y-2.5" aria-label="Hourly uptime">
            {stats.points.slice(-12).map((point) => {
              const rate =
                point.total_checks > 0
                  ? (point.successful_checks / point.total_checks) * 100
                  : 0;
              return (
                <li
                  key={point.bucket_start}
                  className="grid grid-cols-[5.8rem_minmax(0,1fr)_3.8rem] items-center gap-2.5 text-[11px]"
                >
                  <time
                    dateTime={point.bucket_start}
                    className="font-mono text-zinc-400"
                  >
                    {formatDateTime(point.bucket_start)}
                  </time>
                  <span
                    aria-hidden="true"
                    className="h-1.5 overflow-hidden rounded-full bg-zinc-800"
                  >
                    <span
                      className="block h-full rounded-full bg-emerald-400"
                      style={{ width: `${Math.min(100, rate)}%` }}
                    />
                  </span>
                  <span className="text-right font-mono text-zinc-300">
                    {formatUptime(rate)}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
});
