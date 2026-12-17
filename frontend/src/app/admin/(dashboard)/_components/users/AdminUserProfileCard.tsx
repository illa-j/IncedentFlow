import { memo } from 'react';
import { Badge } from '@/shared/components/ui/Badge';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const AdminUserProfileCard = memo(function AdminUserProfileCard({
  user,
}: {
  readonly user: AdminUser;
}) {
  const name =
    [user.first_name, user.last_name].filter(Boolean).join(' ') ||
    'Unnamed user';
  return (
    <section
      aria-labelledby="admin-user-profile-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="admin-user-profile-heading"
            className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50"
          >
            {name}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-zinc-400">{user.id}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={user.is_blocked ? 'danger' : 'success'}>
            {user.is_blocked ? 'Blocked' : 'Active'}
          </Badge>
          <Badge tone={user.plan === 'starter' ? 'neutral' : 'success'}>
            {user.plan}
          </Badge>
        </div>
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Username
          </dt>
          <dd className="mt-1 text-[12.5px] text-zinc-200">
            {user.username ? `@${user.username}` : '—'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Google email
          </dt>
          <dd className="mt-1 break-all text-[12.5px] text-zinc-200">
            {user.google_email ?? '—'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Telegram
          </dt>
          <dd className="mt-1 text-[12.5px] text-zinc-200">
            {user.telegram_id ? `ID ${user.telegram_id}` : 'Not signed in'}
            {user.telegram_linked ? ' · bot linked' : ''}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Language
          </dt>
          <dd className="mt-1 font-mono text-[11.5px] text-zinc-200">
            {user.language_code ?? '—'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Registered
          </dt>
          <dd className="mt-1 font-mono text-[11px] text-zinc-300">
            {formatDateTime(user.registered_at)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
            Last active
          </dt>
          <dd className="mt-1 font-mono text-[11px] text-zinc-300">
            {formatDateTime(user.last_active_at)}
          </dd>
        </div>
      </dl>
    </section>
  );
});
