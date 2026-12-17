'use client';

import { memo } from 'react';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { AdminUserRow } from './AdminUserRow';

interface AdminUsersTableProps {
  readonly users: readonly AdminUser[];
  readonly isOwner: boolean;
  readonly pendingUserId: string | null;
  readonly onToggleBlock: (user: AdminUser) => void;
  readonly onDelete: (user: AdminUser) => void;
}

export const AdminUsersTable = memo(function AdminUsersTable({
  users,
  isOwner,
  pendingUserId,
  onToggleBlock,
  onDelete,
}: AdminUsersTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#111114]">
      <div className="overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[52rem] border-collapse text-left">
          <caption className="sr-only">
            IncidentFlow users with plan, status and usage
          </caption>
          <thead>
            <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
              <th scope="col" className="px-4 py-3 font-medium">
                User
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium md:table-cell"
              >
                Telegram
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium lg:table-cell"
              >
                Usage
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-medium xl:table-cell"
              >
                Registered
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <AdminUserRow
                key={user.id}
                user={user}
                isOwner={isOwner}
                pending={pendingUserId === user.id}
                onToggleBlock={onToggleBlock}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
