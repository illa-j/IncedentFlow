import { memo } from 'react';
import Link from 'next/link';
import { Badge } from '@/shared/components/ui/Badge';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

interface AdminUserRowProps {
  readonly user: AdminUser;
  readonly isOwner: boolean;
  readonly pending: boolean;
  readonly onToggleBlock: (user: AdminUser) => void;
  readonly onDelete: (user: AdminUser) => void;
}

export const AdminUserRow = memo(function AdminUserRow({
  user,
  isOwner,
  pending,
  onToggleBlock,
  onDelete,
}: AdminUserRowProps) {
  const displayName =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Unnamed';
  return (
    <tr className="border-t border-zinc-800/60 align-top">
      <th scope="row" className="px-4 py-3.5 text-left align-top">
        <Link
          href={`/admin/users/${user.id}`}
          className="focus-ring rounded-sm text-[13px] font-medium text-zinc-100 hover:text-indigo-200"
        >
          {displayName}
        </Link>
        <p className="mt-0.5 font-mono text-[10.5px] text-zinc-400">
          {user.username ? `@${user.username}` : user.id}
        </p>
        {user.google_email ? (
          <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">
            {user.google_email}
          </p>
        ) : null}
      </th>
      <td className="px-4 py-3.5 align-top">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={user.is_blocked ? 'danger' : 'success'}>
            {user.is_blocked ? 'Blocked' : 'Active'}
          </Badge>
          <Badge tone={user.plan === 'starter' ? 'neutral' : 'success'}>
            {user.plan}
          </Badge>
        </div>
      </td>
      <td className="hidden px-4 py-3.5 align-top font-mono text-[11px] text-zinc-300 md:table-cell">
        {user.telegram_linked ? 'Linked' : '—'}
      </td>
      <td className="hidden px-4 py-3.5 align-top font-mono text-[11px] text-zinc-300 lg:table-cell">
        {user.monitors_count} monitors
        <br />
        {user.status_pages_count} pages
      </td>
      <td className="hidden px-4 py-3.5 align-top font-mono text-[10.5px] text-zinc-400 xl:table-cell">
        {formatDateTime(user.registered_at)}
      </td>
      <td className="px-4 py-3.5 align-top">
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            href={`/admin/users/${user.id}`}
            className="btn-secondary focus-ring inline-flex h-8 items-center justify-center rounded-lg px-3 text-[11.5px] font-medium"
          >
            View
          </Link>
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={() => onToggleBlock(user)}
                disabled={pending}
                className="btn-secondary focus-ring inline-flex h-8 items-center justify-center rounded-lg px-3 text-[11.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                {user.is_blocked ? 'Unblock' : 'Block'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(user)}
                disabled={pending}
                className="focus-ring inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 text-[11.5px] font-medium text-rose-200 hover:bg-rose-500/[0.12] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Delete
              </button>
            </>
          ) : null}
        </div>
      </td>
    </tr>
  );
});
