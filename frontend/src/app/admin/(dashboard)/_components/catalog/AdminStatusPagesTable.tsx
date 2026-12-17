import { memo } from 'react';
import type { AdminStatusPage } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';
import { AdminTableFrame } from '../../../_components/AdminTableFrame';

export const AdminStatusPagesTable = memo(function AdminStatusPagesTable({
  pages,
}: {
  readonly pages: readonly AdminStatusPage[];
}) {
  return (
    <AdminTableFrame>
      <table className="w-full min-w-[48rem] border-collapse text-left">
        <caption className="sr-only">All IncidentFlow status pages</caption>
        <thead>
          <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
            <th scope="col" className="px-4 py-3 font-medium">
              Page
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Owner
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Visibility
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Monitors
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Updated
            </th>
          </tr>
        </thead>
        <tbody>
          {pages.map((page) => (
            <tr
              key={page.id}
              className="border-t border-zinc-800/60 text-[12px]"
            >
              <th scope="row" className="px-4 py-3 text-left font-normal">
                <p className="font-medium text-zinc-100">{page.title}</p>
                <p className="mt-0.5 font-mono text-[10.5px] text-zinc-400">
                  /status/{page.slug}
                </p>
              </th>
              <td className="px-4 py-3 text-zinc-300">
                {page.owner?.username ?? page.owner?.first_name ?? '—'}
              </td>
              <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                {page.is_public ? 'public' : 'private'}
              </td>
              <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                {page.monitor_count}
              </td>
              <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                {formatDateTime(page.updated_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminTableFrame>
  );
});
