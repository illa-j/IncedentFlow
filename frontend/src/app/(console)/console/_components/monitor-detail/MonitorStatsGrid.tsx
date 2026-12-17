'use client';

import { memo, type ReactNode } from 'react';
import type { Monitor } from '@/shared/features/monitors/schemas';
import {
  formatDateTime,
  formatInterval,
  formatLatency,
  formatUptime,
} from '@/shared/lib/format';

function DetailStat({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] px-4 py-4">
      <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </dt>
      <dd className="mt-1.5 text-[13px] font-medium text-zinc-100">
        {children}
      </dd>
    </div>
  );
}

export const MonitorStatsGrid = memo(function MonitorStatsGrid({
  monitor,
}: {
  readonly monitor: Monitor;
}) {
  return (
    <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <DetailStat label="Uptime 24h">
        {formatUptime(monitor.uptime_24h)}
      </DetailStat>
      <DetailStat label="Uptime 90d">
        {formatUptime(monitor.uptime_90d)}
      </DetailStat>
      <DetailStat label="Average latency (24h)">
        {formatLatency(monitor.avg_latency_ms)}
      </DetailStat>
      <DetailStat label="Last check">
        {formatDateTime(monitor.last_checked_at)}
      </DetailStat>
      <DetailStat label="Check interval">
        {formatInterval(monitor.interval_seconds)}
      </DetailStat>
      <DetailStat label="Timeout">{monitor.timeout_seconds}s</DetailStat>
      <DetailStat label="Failure threshold">
        {monitor.failure_threshold} consecutive
      </DetailStat>
      <DetailStat label="Next check">
        {formatDateTime(monitor.next_check_at)}
      </DetailStat>
    </dl>
  );
});
