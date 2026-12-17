'use client';

import { memo } from 'react';
import { MonitorStatusBadge } from '@/shared/features/monitors/components/MonitorStatusBadge';
import type { PublicStatusMonitor } from '@/shared/features/status-pages/schemas';
import {
  formatLatency,
  formatUptime,
  formatUtcDateTime,
} from '@/shared/lib/format';

export const PublicMonitorCard = memo(function PublicMonitorCard({
  monitor,
}: {
  readonly monitor: PublicStatusMonitor;
}) {
  return (
    <li className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="break-words text-[14.5px] font-medium text-zinc-100">
          {monitor.name}
        </h3>
        <MonitorStatusBadge status={monitor.status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Uptime 24h
          </dt>
          <dd className="mt-1 font-mono text-[15px] text-zinc-100">
            {formatUptime(monitor.uptime_24h)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Uptime 90d
          </dt>
          <dd className="mt-1 font-mono text-[15px] text-zinc-100">
            {formatUptime(monitor.uptime_90d)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Avg latency
          </dt>
          <dd className="mt-1 font-mono text-[15px] text-zinc-100">
            {formatLatency(monitor.avg_latency_ms)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Last check
          </dt>
          <dd className="mt-1 font-mono text-[11.5px] text-zinc-300">
            {formatUtcDateTime(monitor.last_checked_at)}
          </dd>
        </div>
      </dl>
    </li>
  );
});
