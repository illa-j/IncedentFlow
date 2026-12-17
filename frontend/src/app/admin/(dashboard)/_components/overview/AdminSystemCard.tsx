import { memo } from 'react';
import type { AdminSystem } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const AdminSystemCard = memo(function AdminSystemCard({
  system,
}: {
  readonly system: AdminSystem;
}) {
  const items = [
    {
      label: 'PostgreSQL',
      ok: system.database_ok,
      value: system.database_ok ? 'Reachable' : 'Unavailable',
    },
    {
      label: 'Redis',
      ok: !system.redis_enabled || system.redis_ok,
      value: !system.redis_enabled
        ? 'Disabled'
        : system.redis_ok
          ? 'Reachable'
          : 'Unavailable',
    },
    {
      label: 'Telegram poller',
      ok: system.telegram_poller_alive,
      value: system.telegram_poller_alive ? 'Heartbeat active' : 'No heartbeat',
    },
  ];

  return (
    <section
      aria-labelledby="admin-system-summary-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="admin-system-summary-heading"
          className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100"
        >
          System status
        </h2>
        <span className="font-mono text-[10px] text-zinc-400">
          Checked {formatDateTime(system.checked_at)}
        </span>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <li
            key={item.label}
            className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3"
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              {item.label}
            </p>
            <p
              className={
                item.ok
                  ? 'mt-1 text-[12.5px] font-medium text-emerald-300'
                  : 'mt-1 text-[12.5px] font-medium text-amber-300'
              }
            >
              {item.value}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
});
