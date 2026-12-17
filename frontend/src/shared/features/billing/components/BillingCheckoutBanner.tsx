'use client';

import type { BillingPlanId } from '../schemas';
import { BillingCheckoutActions } from './BillingCheckoutActions';

export interface PendingCheckout {
  readonly paymentId: string;
  readonly planId: BillingPlanId;
  readonly planName: string;
  readonly invoiceUrl: string;
  readonly amountStars: number;
  readonly baselineExpiresAt: string | null;
}

interface BillingCheckoutBannerProps {
  readonly checkout: PendingCheckout;
  readonly isFetching: boolean;
  readonly onRefresh: () => void;
  readonly onCancel: () => void;
}

export function BillingCheckoutBanner({
  checkout,
  isFetching,
  onRefresh,
  onCancel,
}: BillingCheckoutBannerProps) {
  return (
    <div
      role="status"
      className="rounded-2xl border border-indigo-400/25 bg-indigo-400/[0.06] px-4 py-4 text-[12.5px] leading-5 text-indigo-100"
    >
      <p className="font-medium">
        Waiting for payment in Telegram — {checkout.planName} (
        {checkout.amountStars} Stars)
      </p>
      <p className="mt-1 text-indigo-200/80">
        Complete the payment in Telegram. This page checks your plan status
        automatically every few seconds.
      </p>
      <BillingCheckoutActions
        invoiceUrl={checkout.invoiceUrl}
        isFetching={isFetching}
        onRefresh={onRefresh}
        onCancel={onCancel}
      />
    </div>
  );
}
