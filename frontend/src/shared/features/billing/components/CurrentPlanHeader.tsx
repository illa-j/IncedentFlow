import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { BillingStatus } from '../schemas';

function statusTone(status: BillingStatus): BadgeTone {
  if (status.status === 'expired') return 'warning';
  if (status.plan === 'starter') return 'neutral';
  return 'success';
}

function statusLabel(status: BillingStatus): string {
  if (status.status === 'expired') return 'Expired';
  if (status.plan === 'starter') return 'Free';
  return 'Active';
}

export function CurrentPlanHeader({
  status,
}: {
  readonly status: BillingStatus;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2
          id="current-plan-heading"
          className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50"
        >
          Current plan
        </h2>
        <p className="mt-1 text-[13px] leading-6 text-zinc-400">
          Plans are billed in Telegram Stars and activate immediately after
          payment.
        </p>
      </div>
      <Badge tone={statusTone(status)}>{statusLabel(status)}</Badge>
    </div>
  );
}
