import { Star } from 'lucide-react';
import type { BillingPlan } from '../schemas';

export function BillingPlanPrice({ plan }: { readonly plan: BillingPlan }) {
  if (plan.id === 'starter') {
    return (
      <p className="mt-3 flex items-baseline gap-2">
        <span className="text-[2rem] font-semibold leading-none tracking-[-0.04em] text-zinc-50">
          Free
        </span>
      </p>
    );
  }

  return (
    <p className="mt-3 flex items-baseline gap-2">
      <span className="text-[2rem] font-semibold leading-none tracking-[-0.04em] text-zinc-50">
        {plan.stars_price}
      </span>
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-300">
        <Star aria-hidden="true" size={12} strokeWidth={2} />
        Stars
      </span>
      <span className="font-mono text-[10.5px] text-zinc-400">
        / {plan.duration_days} days
      </span>
    </p>
  );
}
