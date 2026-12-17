'use client';

import { memo } from 'react';
import { Badge } from '@/shared/components/ui/Badge';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useMonitorChecks } from '@/shared/features/monitors/hooks';
import type { MonitorRange } from '@/shared/features/monitors/schemas';
import { formatDateTime, formatLatency } from '@/shared/lib/format';

interface MonitorChecksCardProps {
  readonly monitorId: string;
  readonly range: MonitorRange;
}

export const MonitorChecksCard = memo(function MonitorChecksCard({
  monitorId,
  range,
}: MonitorChecksCardProps) {
  const checksQuery = useMonitorChecks(monitorId, range);
  const checks = checksQuery.data ?? [];

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5">
      <h3 className="text-[14px] font-medium text-zinc-100">Raw checks</h3>
      {checksQuery.isPending ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : checksQuery.isError ? (
        <div className="mt-4">
          <ErrorState
            title="Couldn't load checks"
            message={
              checksQuery.error instanceof Error
                ? checksQuery.error.message
                : 'Unable to load checks for this range.'
            }
            onRetry={() => void checksQuery.refetch()}
          />
        </div>
      ) : checks.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
          No checks recorded for this range yet. A pending monitor gets its
          first result within a few seconds.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left">
            <caption className="sr-only">
              Raw checks for the selected range
            </caption>
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                <th scope="col" className="pb-2 font-medium">
                  Time
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Result
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Status
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Latency
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Region
                </th>
              </tr>
            </thead>
            <tbody>
              {checks.map((check) => (
                <tr
                  key={`${check.id ?? check.checked_at}-${check.checked_at}`}
                  className="border-t border-zinc-800/60"
                >
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-zinc-400">
                    {formatDateTime(check.checked_at)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={check.ok ? 'success' : 'danger'}>
                      {check.ok ? 'Up' : 'Failed'}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11.5px] text-zinc-300">
                    {check.status_code ?? '—'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11.5px] text-zinc-300">
                    {formatLatency(check.latency_ms)}
                  </td>
                  <td className="py-2.5 font-mono text-[11px] text-zinc-400">
                    {check.region}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});
