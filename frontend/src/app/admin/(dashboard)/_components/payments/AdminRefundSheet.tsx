'use client';

import { useRef, useState } from 'react';
import { useRefundAdminPayment } from '@/shared/features/admin/hooks';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { AdminConfirmSheet } from '../../../_components/AdminConfirmSheet';

interface AdminRefundSheetProps {
  readonly payment: AdminPayment;
  readonly onClose: () => void;
  readonly onRefunded: (message: string) => void;
}

export function AdminRefundSheet({
  payment,
  onClose,
  onRefunded,
}: AdminRefundSheetProps) {
  const mutation = useRefundAdminPayment();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRefund = async () => {
    const reason = reasonRef.current?.value ?? '';
    if (reason.trim().length < 3) {
      setError('Enter a refund reason (at least 3 characters).');
      return;
    }
    setError(null);
    try {
      await mutation.mutateAsync({
        paymentId: payment.id,
        reason: reason.trim(),
      });
      onRefunded('Payment refunded and plan access updated.');
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Unable to refund payment.',
      );
    }
  };

  return (
    <AdminConfirmSheet
      open
      title="Refund payment"
      description="Refunds Stars through Telegram and revokes the corresponding plan access. This cannot be undone."
      confirmLabel="Refund payment"
      pending={mutation.isPending}
      error={error}
      danger
      onClose={onClose}
      onConfirm={() => void handleRefund()}
    >
      <div className="space-y-3">
        <p className="text-[13px] text-zinc-300">
          {payment.user_name ?? payment.username} · {payment.amount_stars} ⭐ ·{' '}
          {payment.plan}
        </p>
        <div>
          <label
            htmlFor="admin-refund-reason"
            className="mb-1.5 block text-[12.5px] font-medium text-zinc-200"
          >
            Refund reason
          </label>
          <textarea
            ref={reasonRef}
            id="admin-refund-reason"
            rows={3}
            placeholder="Customer request…"
            className="w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 py-2.5 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
          />
        </div>
      </div>
    </AdminConfirmSheet>
  );
}
