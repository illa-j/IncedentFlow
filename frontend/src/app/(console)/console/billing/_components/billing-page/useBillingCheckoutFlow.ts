'use client';

import { useEffect, useState } from 'react';
import {
  useBillingPlans,
  useBillingStatus,
  useCreateBillingCheckout,
} from '@/shared/features/billing/hooks';
import type { PendingCheckout } from '@/shared/features/billing/components/BillingCheckoutBanner';
import type {
  BillingPlanId,
  BillingStatus,
} from '@/shared/features/billing/schemas';

const PLAN_RANK: Record<BillingPlanId, number> = {
  starter: 0,
  pro: 1,
  team: 2,
};

const POLL_INTERVAL_MS = 3000;

function isPlanActivated(
  status: BillingStatus,
  pending: PendingCheckout,
): boolean {
  if (status.plan === pending.planId) {
    return status.expires_at !== pending.baselineExpiresAt;
  }
  return PLAN_RANK[status.plan] > PLAN_RANK[pending.planId];
}

export function useBillingCheckoutFlow() {
  const plansQuery = useBillingPlans();
  const statusQuery = useBillingStatus();
  const checkoutMutation = useCreateBillingCheckout();
  const [pendingCheckout, setPendingCheckout] =
    useState<PendingCheckout | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const { refetch } = statusQuery;
  const status = statusQuery.data;
  const plans = plansQuery.data ?? [];

  useEffect(() => {
    if (!pendingCheckout) return;
    let cancelled = false;

    const checkStatus = async () => {
      if (cancelled) return;
      const result = await refetch();
      if (cancelled || !result.data) return;
      if (!isPlanActivated(result.data, pendingCheckout)) return;
      setNotice(
        `Payment received — your ${pendingCheckout.planName} plan is active.`,
      );
      setPendingCheckout(null);
    };

    const intervalId = window.setInterval(() => {
      void checkStatus();
    }, POLL_INTERVAL_MS);
    const handleFocus = () => {
      void checkStatus();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [pendingCheckout, refetch]);

  const handleRefreshStatus = async () => {
    const result = await refetch();
    if (!pendingCheckout || !result.data) return;
    if (!isPlanActivated(result.data, pendingCheckout)) return;
    setNotice(
      `Payment received — your ${pendingCheckout.planName} plan is active.`,
    );
    setPendingCheckout(null);
  };

  const handleCheckout = async (planId: BillingPlanId) => {
    if (planId === 'starter') return;
    setCheckoutError(null);
    setNotice(null);
    if (!status?.telegram_ready) {
      setCheckoutError(
        'Connect Telegram to your account in Settings before purchasing a plan.',
      );
      return;
    }
    const plan = plans.find((item) => item.id === planId);
    try {
      const result = await checkoutMutation.mutateAsync(planId);
      setPendingCheckout({
        paymentId: result.payment_id,
        planId,
        planName: plan?.name ?? planId,
        invoiceUrl: result.invoice_url,
        amountStars: result.amount_stars,
        baselineExpiresAt: status.expires_at,
      });
      window.open(result.invoice_url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : 'Unable to start Telegram Stars checkout.',
      );
    }
  };

  return {
    plansQuery,
    statusQuery,
    plans,
    status,
    pendingCheckout,
    notice,
    checkoutError,
    pendingPlanId:
      pendingCheckout?.planId ?? checkoutMutation.variables ?? null,
    isCheckingOut: checkoutMutation.isPending,
    handleCheckout,
    handleRefreshStatus,
    refreshStatus: () => void refetch(),
    clearPendingCheckout: () => setPendingCheckout(null),
  };
}
