'use client';

import { Sheet } from '@/shared/components/ui/Sheet';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { formatDateTime } from '@/shared/lib/format';

interface AdminPaymentDetailSheetProps {
  readonly payment: AdminPayment | null;
  readonly onClose: () => void;
}

export function AdminPaymentDetailSheet({
  payment,
  onClose,
}: AdminPaymentDetailSheetProps) {
  if (!payment) return null;

  return (
    <Sheet open onOpenChange={(next) => (next ? undefined : onClose())}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>Payment details</Sheet.Title>
            <Sheet.Description>
              Telegram Stars transaction and delivery metadata.
            </Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          {payment ? (
            <dl className="space-y-3 text-[12.5px]">
              {[
                ['Payment ID', payment.id],
                ['User ID', payment.user_id],
                ['User', payment.user_name ?? payment.username ?? '—'],
                ['Plan', payment.plan],
                ['Amount', `${payment.amount_stars} ${payment.currency}`],
                ['Status', payment.status],
                ['Charge ID', payment.telegram_payment_charge_id ?? '—'],
                ['Provider ID', payment.provider_payment_charge_id ?? '—'],
                ['Paid at', formatDateTime(payment.paid_at)],
                ['Refunded at', formatDateTime(payment.refunded_at)],
                ['Created at', formatDateTime(payment.created_at)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3"
                >
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
                    {label}
                  </dt>
                  <dd className="mt-1 break-all font-mono text-[11.5px] text-zinc-200">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  );
}
