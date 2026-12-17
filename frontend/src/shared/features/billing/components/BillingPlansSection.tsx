import type { BillingPlan, BillingPlanId, BillingStatus } from '../schemas';
import { BillingPlansGrid } from './BillingPlansGrid';

interface BillingPlansSectionProps {
  readonly plans: readonly BillingPlan[];
  readonly status: BillingStatus;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly pendingPlanId: BillingPlanId | null;
  readonly isCheckingOut: boolean;
  readonly onCheckout: (planId: BillingPlanId) => void;
  readonly onRetry: () => void;
}

export function BillingPlansSection({
  plans,
  status,
  isPending,
  isError,
  error,
  pendingPlanId,
  isCheckingOut,
  onCheckout,
  onRetry,
}: BillingPlansSectionProps) {
  return (
    <section aria-labelledby="billing-plans-heading">
      <div>
        <h2
          id="billing-plans-heading"
          className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
        >
          Available plans
        </h2>
        <p className="mt-1 text-[13px] leading-5 text-zinc-400">
          One-time 30-day purchases in Telegram Stars. Buying the same plan
          again extends your current period.
        </p>
      </div>

      <div className="mt-4">
        <BillingPlansGrid
          plans={plans}
          status={status}
          isPending={isPending}
          isError={isError}
          error={error}
          pendingPlanId={pendingPlanId}
          isCheckingOut={isCheckingOut}
          onCheckout={onCheckout}
          onRetry={onRetry}
        />
      </div>
    </section>
  );
}
