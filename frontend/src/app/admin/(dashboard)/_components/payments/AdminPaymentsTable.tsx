'use client';

import { memo } from 'react';
import Link from 'next/link';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';
import { AdminPaymentStatusBadge } from './AdminPaymentStatusBadge';

interface AdminPaymentsTableProps {
  readonly payments: readonly AdminPayment[];
  readonly isOwner: boolean;
  readonly onView: (payment: AdminPayment) => void;
  readonly onRefund: (payment: AdminPayment) => void;
}

export const AdminPaymentsTable = memo(function AdminPaymentsTable({
  payments,
  isOwner,
  onView,
  onRefund,
}: AdminPaymentsTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#111114]">
      <div className="overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[52rem] border-collapse text-left">
          <caption className="sr-only">Telegram Stars payments</caption>
          <thead>
            <tr className="bg-zinc-900/40 text-[10.5px] uppercase tracking-[0.1em] text-zinc-400">
              <th scope="col" className="px-4 py-3 font-medium">
                User
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Plan
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Amount
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Created
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} className="border-t border-zinc-800/60">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  <Link
                    href={`/admin/users/${payment.user_id}`}
                    className="focus-ring rounded-sm text-[12.5px] font-medium text-zinc-100 hover:text-indigo-200"
                  >
                    {payment.user_name ?? payment.username ?? payment.user_id}
                  </Link>
                  <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                    {payment.id}
                  </p>
                </th>
                <td className="px-4 py-3 text-[12px] capitalize text-zinc-200">
                  {payment.plan}
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-zinc-100">
                  {payment.amount_stars} ⭐
                </td>
                <td className="px-4 py-3">
                  <AdminPaymentStatusBadge status={payment.status} />
                </td>
                <td className="px-4 py-3 font-mono text-[10.5px] text-zinc-400">
                  {formatDateTime(payment.created_at)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onView(payment)}
                      className="btn-secondary focus-ring inline-flex h-8 items-center justify-center rounded-lg px-3 text-[11.5px] font-medium"
                    >
                      View
                    </button>
                    {isOwner && payment.status === 'paid' ? (
                      <button
                        type="button"
                        onClick={() => onRefund(payment)}
                        className="focus-ring inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 text-[11.5px] font-medium text-rose-200 hover:bg-rose-500/[0.12]"
                      >
                        Refund
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
