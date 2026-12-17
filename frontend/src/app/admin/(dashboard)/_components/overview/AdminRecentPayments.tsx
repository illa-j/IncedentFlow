import { memo } from 'react';
import Link from 'next/link';
import type { AdminPayment } from '@/shared/features/admin/schemas';

export const AdminRecentPayments = memo(function AdminRecentPayments({
  payments,
}: {
  readonly payments: readonly AdminPayment[];
}) {
  return (
    <section
      aria-labelledby="admin-recent-payments-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="admin-recent-payments-heading"
          className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100"
        >
          Recent payments
        </h2>
        <Link
          href="/admin/payments"
          className="focus-ring rounded-sm text-[12px] font-medium text-indigo-300 hover:text-indigo-200"
        >
          View all
        </Link>
      </div>
      {payments.length === 0 ? (
        <p className="mt-4 text-[12.5px] text-zinc-400">No payments yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-zinc-800/70">
          {payments.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-zinc-100">
                  {payment.user_name ?? payment.username ?? payment.user_id}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                  {payment.plan} · {payment.amount_stars} ⭐ · {payment.status}
                </p>
              </div>
              <Link
                href={`/admin/users/${payment.user_id}`}
                className="focus-ring rounded-sm font-mono text-[10.5px] text-indigo-300 hover:text-indigo-200"
              >
                User
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
});
