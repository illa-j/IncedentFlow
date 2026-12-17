import { memo } from 'react';
import type { AdminOverview } from '@/shared/features/admin/schemas';
import { AdminKpiCard } from './AdminKpiCard';

export const AdminKpiGrid = memo(function AdminKpiGrid({
  overview,
}: {
  readonly overview: AdminOverview;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100">
          Accounts
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminKpiCard
            label="Users"
            value={overview.users_total}
            hint={`+${overview.users_new_today} today`}
          />
          <AdminKpiCard
            label="Blocked"
            value={overview.users_blocked}
            hint="Accounts with access revoked"
          />
          <AdminKpiCard
            label="Telegram linked"
            value={overview.telegram_linked_users}
            hint="Users with Telegram connected"
          />
          <AdminKpiCard
            label="Paid subscriptions"
            value={
              overview.active_pro_subscriptions +
              overview.active_team_subscriptions
            }
            hint={`Pro ${overview.active_pro_subscriptions} · Team ${overview.active_team_subscriptions}`}
          />
        </div>
      </div>

      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100">
          Monitoring
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminKpiCard
            label="Monitors"
            value={overview.monitors_total}
            hint={`${overview.monitors_paused} paused`}
          />
          <AdminKpiCard
            label="Monitors down"
            value={overview.monitors_down}
            hint="Currently failing checks"
          />
          <AdminKpiCard
            label="Open incidents"
            value={overview.open_incidents}
            hint="Not resolved yet"
          />
          <AdminKpiCard
            label="Status pages"
            value={overview.status_pages_total}
            hint={`${overview.status_pages_public} public`}
          />
        </div>
      </div>

      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100">
          Telegram Stars · last 30 days
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AdminKpiCard
            label="Stars received"
            value={`${overview.stars_paid_30d} ⭐`}
            hint={`${overview.payments_paid_30d} paid payments`}
          />
          <AdminKpiCard
            label="Stars refunded"
            value={`${overview.stars_refunded_30d} ⭐`}
            hint="Refunded in the last 30 days"
          />
          <AdminKpiCard
            label="Net Stars"
            value={`${overview.stars_paid_30d - overview.stars_refunded_30d} ⭐`}
            hint="Received minus refunded"
          />
        </div>
      </div>
    </div>
  );
});
