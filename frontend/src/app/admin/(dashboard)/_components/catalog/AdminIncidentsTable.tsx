import { memo } from 'react';
import type { AdminIncident } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';
import { AdminTableFrame } from '../../../_components/AdminTableFrame';

export const AdminIncidentsTable = memo(function AdminIncidentsTable({
  incidents,
}: {
  readonly incidents: readonly AdminIncident[];
}) {
  return (
    <AdminTableFrame>
      <table className="w-full min-w-[48rem] border-collapse text-left">
        <caption className="sr-only">All IncidentFlow incidents</caption>
        <thead>
          <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
            <th scope="col" className="px-4 py-3 font-medium">
              Incident
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Owner
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Severity / status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Started
            </th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr
              key={incident.id}
              className="border-t border-zinc-800/60 text-[12px]"
            >
              <th scope="row" className="px-4 py-3 text-left font-normal">
                <p className="font-medium text-zinc-100">{incident.title}</p>
                <p className="mt-0.5 text-[10.5px] text-zinc-400">
                  {incident.monitor_name ?? 'Unknown monitor'}
                </p>
              </th>
              <td className="px-4 py-3 text-zinc-300">
                {incident.owner?.username ?? incident.owner?.first_name ?? '—'}
              </td>
              <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                {incident.severity} · {incident.status}
              </td>
              <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                {formatDateTime(incident.started_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminTableFrame>
  );
});
