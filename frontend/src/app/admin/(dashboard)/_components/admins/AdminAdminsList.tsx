import { memo } from 'react';
import { Badge } from '@/shared/components/ui/Badge';
import type { Admin } from '@/shared/features/admin/schemas';

interface AdminAdminsListProps {
  readonly admins: readonly Admin[];
  readonly currentAdmin: Admin;
  readonly onDelete: (admin: Admin) => void;
}

export const AdminAdminsList = memo(function AdminAdminsList({
  admins,
  currentAdmin,
  onDelete,
}: AdminAdminsListProps) {
  return (
    <section
      aria-labelledby="admin-admins-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <h2
        id="admin-admins-heading"
        className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100"
      >
        Administrators
      </h2>
      <ul className="mt-4 divide-y divide-zinc-800/70">
        {admins.map((admin) => {
          const isSelf = admin.id === currentAdmin.id;
          const canDelete = !admin.is_owner && !isSelf;
          return (
            <li
              key={admin.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate text-[13px] font-medium text-zinc-100">
                  {admin.username}
                </span>
                <Badge tone={admin.is_owner ? 'success' : 'neutral'}>
                  {admin.is_owner ? 'Owner' : 'Admin'}
                </Badge>
                {isSelf ? (
                  <span className="font-mono text-[10px] text-zinc-400">
                    you
                  </span>
                ) : null}
              </div>
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => onDelete(admin)}
                  className="focus-ring inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 text-[11.5px] font-medium text-rose-200 hover:bg-rose-500/[0.12]"
                >
                  Delete
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
});
