import { memo } from 'react';
import Link from 'next/link';
import type { AdminAuditLog } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const AdminRecentAudit = memo(function AdminRecentAudit({
  entries,
}: {
  readonly entries: readonly AdminAuditLog[];
}) {
  return (
    <section
      aria-labelledby="admin-recent-audit-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="admin-recent-audit-heading"
          className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100"
        >
          Recent admin activity
        </h2>
        <Link
          href="/admin/audit"
          className="focus-ring rounded-sm text-[12px] font-medium text-indigo-300 hover:text-indigo-200"
        >
          View all
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="mt-4 text-[12.5px] text-zinc-400">
          No admin activity yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="text-[12px] leading-5">
              <p className="text-zinc-200">
                <span className="font-medium">{entry.admin_username}</span>{' '}
                <span className="font-mono text-[10.5px] text-indigo-300">
                  {entry.action}
                </span>
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                {formatDateTime(entry.created_at)}
                {entry.target_id ? ` · ${entry.target_id}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
});
