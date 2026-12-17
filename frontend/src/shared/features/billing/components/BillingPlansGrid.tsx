import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import type { BillingPlan, BillingPlanId, BillingStatus } from '../schemas';
import { BillingPlanCard } from './BillingPlanCard';

interface BillingPlansGridProps {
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

export function BillingPlansGrid({
  plans,
  status,
  isPending,
  isError,
  error,
  pendingPlanId,
  isCheckingOut,
  onCheckout,
  onRetry,
}: BillingPlansGridProps) {
  if (isPending) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Couldn't load plans"
        message={
          error instanceof Error
            ? error.message
            : 'Unable to load available plans. Please try again.'
        }
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.map((plan) => (
        <BillingPlanCard
          key={plan.id}
          plan={plan}
          status={status}
          pendingPlanId={pendingPlanId}
          isCheckingOut={isCheckingOut}
          onCheckout={onCheckout}
        />
      ))}
    </div>
  );
}
