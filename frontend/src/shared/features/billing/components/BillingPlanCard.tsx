'use client';

import { cx } from '@/shared/lib/cx';
import type { BillingPlan, BillingPlanId, BillingStatus } from '../schemas';
import { BillingPlanFeatureList } from './BillingPlanFeatureList';
import { BillingPlanPrice } from './BillingPlanPrice';

const PLAN_RANK: Record<BillingPlanId, number> = {
  starter: 0,
  pro: 1,
  team: 2,
};

interface BillingPlanCardProps {
  readonly plan: BillingPlan;
  readonly status: BillingStatus;
  readonly pendingPlanId: BillingPlanId | null;
  readonly isCheckingOut: boolean;
  readonly onCheckout: (planId: BillingPlanId) => void;
}

function buttonLabel(plan: BillingPlan, status: BillingStatus): string {
  if (plan.id === 'starter') {
    return status.plan === 'starter' ? 'Current plan' : 'Included';
  }
  const active = status.status === 'active';
  if (active && status.plan === plan.id) return 'Extend 30 days';
  if (active && PLAN_RANK[status.plan] > PLAN_RANK[plan.id]) {
    return 'Lower plan';
  }
  return `Upgrade to ${plan.name}`;
}

export function BillingPlanCard({
  plan,
  status,
  pendingPlanId,
  isCheckingOut,
  onCheckout,
}: BillingPlanCardProps) {
  const isPaid = plan.id !== 'starter';
  const active = status.status === 'active';
  const isLower =
    isPaid && active && PLAN_RANK[status.plan] > PLAN_RANK[plan.id];
  const isPendingThisPlan = pendingPlanId === plan.id;
  const disabled =
    !isPaid ||
    !status.telegram_ready ||
    isLower ||
    isCheckingOut ||
    pendingPlanId !== null;
  const label = buttonLabel(plan, status);

  return (
    <article
      className={cx(
        'flex h-full flex-col rounded-2xl border p-5 sm:p-6',
        plan.id === 'pro'
          ? 'border-indigo-400/35 bg-[linear-gradient(180deg,rgba(99,102,241,0.09)_0%,#111114_35%)]'
          : 'border-zinc-800/80 bg-[#111114]',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-50">
          {plan.name}
        </h3>
        {isPendingThisPlan ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-indigo-300">
            Waiting…
          </span>
        ) : null}
      </div>

      <BillingPlanPrice plan={plan} />

      <p className="mt-2 font-mono text-[10.5px] text-zinc-400">
        {plan.limits.max_monitors} monitors · {plan.limits.max_status_pages}{' '}
        status pages
      </p>

      <BillingPlanFeatureList features={plan.features} />

      <button
        type="button"
        onClick={() => onCheckout(plan.id)}
        disabled={disabled}
        className={cx(
          'focus-ring mt-6 inline-flex h-10 w-full items-center justify-center rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60',
          plan.id === 'pro' ? 'btn-primary' : 'btn-secondary',
        )}
      >
        {isPendingThisPlan && isCheckingOut ? 'Creating invoice…' : label}
      </button>
      {isPaid && !status.telegram_ready ? (
        <p className="mt-2 text-center text-[11px] leading-4 text-zinc-400">
          Connect Telegram in Settings to purchase this plan.
        </p>
      ) : null}
    </article>
  );
}
