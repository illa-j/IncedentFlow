import { memo } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  formatDateTime,
  formatInterval,
  formatLatency,
  formatUptime,
} from '@/shared/lib/format';
import type { Monitor } from '../schemas';
import { MonitorStatusBadge } from './MonitorStatusBadge';

interface MonitorRowProps {
  readonly monitor: Monitor;
}

export const MonitorRow = memo(function MonitorRow({
  monitor,
}: MonitorRowProps) {
  return (
    <tr className="border-t border-zinc-800/60 transition-colors hover:bg-zinc-900/30">
      <th scope="row" className="px-4 py-3.5 text-left align-middle">
        <Link
          href={`/console/monitors/${monitor.id}`}
          className="focus-ring group inline-flex max-w-[16rem] items-center gap-1.5 rounded-sm text-[13.5px] font-medium text-zinc-100 transition-colors hover:text-indigo-200"
        >
          <span className="truncate">{monitor.name}</span>
          <ArrowUpRight
            aria-hidden="true"
            size={13}
            strokeWidth={2}
            className="shrink-0 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-300"
          />
        </Link>
        <span className="mt-0.5 block max-w-[18rem] truncate font-mono text-[10.5px] text-zinc-400">
          {monitor.url}
        </span>
      </th>
      <td className="px-4 py-3.5 align-middle">
        <MonitorStatusBadge status={monitor.status} />
      </td>
      <td className="px-4 py-3.5 font-mono text-[12px] text-zinc-300 align-middle">
        {formatUptime(monitor.uptime_24h)}
      </td>
      <td className="hidden px-4 py-3.5 font-mono text-[12px] text-zinc-300 align-middle md:table-cell">
        {formatUptime(monitor.uptime_90d)}
      </td>
      <td className="hidden px-4 py-3.5 font-mono text-[12px] text-zinc-300 align-middle sm:table-cell">
        {formatLatency(monitor.avg_latency_ms)}
      </td>
      <td className="hidden px-4 py-3.5 font-mono text-[12px] text-zinc-300 align-middle lg:table-cell">
        {formatInterval(monitor.interval_seconds)}
      </td>
      <td className="hidden px-4 py-3.5 font-mono text-[11.5px] text-zinc-400 align-middle xl:table-cell">
        {formatDateTime(monitor.last_checked_at)}
      </td>
    </tr>
  );
});
