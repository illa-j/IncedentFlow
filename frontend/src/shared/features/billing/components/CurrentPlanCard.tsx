'use client';

import { RefreshCw } from 'lucide-react';
import type { BillingPlan, BillingStatus } from '../schemas';
import { CurrentPlanHeader } from './CurrentPlanHeader';
import { CurrentPlanStats } from './CurrentPlanStats';

interface CurrentPlanCardProps {
  readonly status: BillingStatus;
  readonly plans: readonly BillingPlan[];
  readonly isFetching: boolean;
  readonly onRefresh: () => void;
}

export function CurrentPlanCard({
  status,
  plans,
  isFetching,
  onRefresh,
}: CurrentPlanCardProps) {
  const plan = plans.find((item) => item.id === status.plan);
  const planName = plan?.name ?? status.plan;

  return (
    <section
      aria-labelledby="current-plan-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5 sm:p-6"
    >
      <CurrentPlanHeader status={status} />
      <CurrentPlanStats status={status} planName={planName} />

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="btn-secondary focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-[12px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            size={13}
            strokeWidth={2}
            className={isFetching ? 'animate-spin' : undefined}
          />
          {isFetching ? 'Refreshing…' : 'Refresh plan status'}
        </button>
      </div>
    </section>
  );
}
