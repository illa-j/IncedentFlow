import { memo } from 'react';
import { Badge } from '@/shared/components/ui/Badge';
import type { AdminUser } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const AdminUserSubscriptionCard = memo(
  function AdminUserSubscriptionCard({ user }: { readonly user: AdminUser }) {
    return (
      <section
        aria-labelledby="admin-user-subscription-heading"
        className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
      >
        <h2
          id="admin-user-subscription-heading"
          className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50"
        >
          Subscription & usage
        </h2>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              Plan
            </dt>
            <dd className="mt-1 flex items-center gap-2 text-[13px] text-zinc-100">
              <span className="capitalize">{user.plan}</span>
              <Badge
                tone={
                  user.subscription_status === 'active'
                    ? 'success'
                    : user.subscription_status === 'expired'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {user.subscription_status}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              Plan expires
            </dt>
            <dd className="mt-1 font-mono text-[11.5px] text-zinc-300">
              {formatDateTime(user.plan_expires_at)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              Monitors
            </dt>
            <dd className="mt-1 font-mono text-[13px] text-zinc-100">
              {user.monitors_count}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              Status pages
            </dt>
            <dd className="mt-1 font-mono text-[13px] text-zinc-100">
              {user.status_pages_count}
            </dd>
          </div>
        </dl>
      </section>
    );
  },
);
