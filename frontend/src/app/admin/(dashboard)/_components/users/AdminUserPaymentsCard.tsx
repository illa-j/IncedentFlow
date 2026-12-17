import { memo } from 'react';
import Link from 'next/link';
import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

function statusTone(status: AdminPayment['status']): BadgeTone {
  if (status === 'paid') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'refunded') return 'neutral';
  return 'danger';
}

export const AdminUserPaymentsCard = memo(function AdminUserPaymentsCard({
  payments,
}: {
  readonly payments: readonly AdminPayment[];
}) {
  return (
    <section
      aria-labelledby="admin-user-payments-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="admin-user-payments-heading"
          className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50"
        >
          Payments
        </h2>
        <Link
          href="/admin/payments"
          className="focus-ring rounded-sm text-[12px] font-medium text-indigo-300 hover:text-indigo-200"
        >
          All payments
        </Link>
      </div>
      {payments.length === 0 ? (
        <p className="mt-4 text-[12.5px] text-zinc-400">
          This user has no payments yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto" tabIndex={0}>
          <table className="w-full min-w-[34rem] border-collapse text-left">
            <caption className="sr-only">User payment history</caption>
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                <th scope="col" className="pb-2 font-medium">
                  Plan
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Amount
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Status
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr
                  key={payment.id}
                  className="border-t border-zinc-800/60 text-[12px]"
                >
                  <td className="py-2.5 pr-3 capitalize text-zinc-200">
                    {payment.plan}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-zinc-200">
                    {payment.amount_stars} ⭐
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={statusTone(payment.status)}>
                      {payment.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 font-mono text-[10.5px] text-zinc-400">
                    {formatDateTime(payment.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
});
