'use client';

import { ErrorState } from '@/shared/components/ui/ErrorState';
import { BillingCheckoutBanner } from '@/shared/features/billing/components/BillingCheckoutBanner';
import { BillingErrorAlert } from '@/shared/features/billing/components/BillingErrorAlert';
import { BillingNotice } from '@/shared/features/billing/components/BillingNotice';
import { BillingPlansSection } from '@/shared/features/billing/components/BillingPlansSection';
import { BillingStatusSkeleton } from '@/shared/features/billing/components/BillingStatusSkeleton';
import { CurrentPlanCard } from '@/shared/features/billing/components/CurrentPlanCard';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { BillingPageHeader } from './billing-page/BillingPageHeader';
import { useBillingCheckoutFlow } from './billing-page/useBillingCheckoutFlow';

export function BillingPageView() {
  useDocumentTitle('Billing — IncidentFlow');
  const flow = useBillingCheckoutFlow();
  const { plansQuery, statusQuery, status } = flow;

  return (
    <div>
      <BillingPageHeader />

      <div className="mt-6 space-y-4">
        {flow.notice ? <BillingNotice message={flow.notice} /> : null}
        {flow.checkoutError ? (
          <BillingErrorAlert message={flow.checkoutError} />
        ) : null}
        {flow.pendingCheckout ? (
          <BillingCheckoutBanner
            checkout={flow.pendingCheckout}
            isFetching={statusQuery.isFetching}
            onRefresh={() => void flow.handleRefreshStatus()}
            onCancel={flow.clearPendingCheckout}
          />
        ) : null}
      </div>

      <div className="mt-6 max-w-5xl space-y-8">
        {statusQuery.isPending ? (
          <BillingStatusSkeleton />
        ) : statusQuery.isError || !status ? (
          <ErrorState
            title="Couldn't load billing status"
            message={
              statusQuery.error instanceof Error
                ? statusQuery.error.message
                : 'Unable to load your plan. Please try again.'
            }
            onRetry={flow.refreshStatus}
          />
        ) : (
          <>
            <CurrentPlanCard
              status={status}
              plans={flow.plans}
              isFetching={statusQuery.isFetching}
              onRefresh={flow.refreshStatus}
            />

            <BillingPlansSection
              plans={flow.plans}
              status={status}
              isPending={plansQuery.isPending}
              isError={plansQuery.isError}
              error={plansQuery.error}
              pendingPlanId={flow.pendingPlanId}
              isCheckingOut={flow.isCheckingOut}
              onCheckout={(planId) => void flow.handleCheckout(planId)}
              onRetry={() => void plansQuery.refetch()}
            />
          </>
        )}
      </div>
    </div>
  );
}
