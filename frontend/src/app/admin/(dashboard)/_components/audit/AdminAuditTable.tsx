import { memo } from 'react';
import type { AdminAuditLog } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const AdminAuditTable = memo(function AdminAuditTable({
  entries,
}: {
  readonly entries: readonly AdminAuditLog[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#111114]">
      <div className="overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[52rem] border-collapse text-left">
          <caption className="sr-only">Administrator audit log</caption>
          <thead>
            <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
              <th scope="col" className="px-4 py-3 font-medium">
                Time
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Admin
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Action
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Target
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                IP
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Details
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-zinc-800/60">
                <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                  {formatDateTime(entry.created_at)}
                </td>
                <td className="px-4 py-3 text-[12px] font-medium text-zinc-200">
                  {entry.admin_username}
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-indigo-300">
                  {entry.action}
                </td>
                <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-300">
                  {entry.target_type
                    ? `${entry.target_type} ${entry.target_id ?? ''}`
                    : '—'}
                </td>
                <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                  {entry.ip_address ?? '—'}
                </td>
                <td className="max-w-[22rem] px-4 py-3">
                  {entry.payload ? (
                    <details className="text-[11.5px] text-zinc-300">
                      <summary className="cursor-pointer font-mono text-[10.5px] text-indigo-300">
                        payload
                      </summary>
                      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-800 bg-[#0c0c0f] p-2 font-mono text-[10.5px] text-zinc-300">
                        {JSON.stringify(entry.payload, null, 2)}
                      </pre>
                    </details>
                  ) : (
                    <span className="text-[11px] text-zinc-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
