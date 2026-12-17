import { memo } from 'react';
import type { AdminMonitor } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';
import { AdminTableFrame } from '../../../_components/AdminTableFrame';

export const AdminMonitorsTable = memo(function AdminMonitorsTable({
  monitors,
}: {
  readonly monitors: readonly AdminMonitor[];
}) {
  return (
    <AdminTableFrame>
      <table className="w-full min-w-[48rem] border-collapse text-left">
        <caption className="sr-only">All IncidentFlow monitors</caption>
        <thead>
          <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
            <th scope="col" className="px-4 py-3 font-medium">
              Monitor
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Owner
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Last check
            </th>
          </tr>
        </thead>
        <tbody>
          {monitors.map((monitor) => (
            <tr
              key={monitor.id}
              className="border-t border-zinc-800/60 text-[12px]"
            >
              <th scope="row" className="px-4 py-3 text-left font-normal">
                <p className="font-medium text-zinc-100">{monitor.name}</p>
                <p className="mt-0.5 max-w-[18rem] truncate font-mono text-[10.5px] text-zinc-400">
                  {monitor.url}
                </p>
              </th>
              <td className="px-4 py-3 text-zinc-300">
                {monitor.owner?.username ?? monitor.owner?.first_name ?? '—'}
              </td>
              <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                {monitor.status}
                {!monitor.is_active ? ' · paused' : ''}
              </td>
              <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                {formatDateTime(monitor.last_checked_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminTableFrame>
  );
});
