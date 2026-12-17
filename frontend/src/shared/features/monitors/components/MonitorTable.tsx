import { memo } from 'react';
import type { Monitor } from '../schemas';
import { MonitorRow } from './MonitorRow';

interface MonitorTableProps {
  readonly monitors: readonly Monitor[];
}

export const MonitorTable = memo(function MonitorTable({
  monitors,
}: MonitorTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#111114] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-left">
          <caption className="sr-only">
            Monitors with current status, uptime and latency
          </caption>
          <thead>
            <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
              <th scope="col" className="px-4 py-3 font-medium">
                Monitor
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Uptime 24h
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium md:table-cell"
              >
                Uptime 90d
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium sm:table-cell"
              >
                Latency
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium lg:table-cell"
              >
                Interval
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium xl:table-cell"
              >
                Last check
              </th>
            </tr>
          </thead>
          <tbody>
            {monitors.map((monitor) => (
              <MonitorRow key={monitor.id} monitor={monitor} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
