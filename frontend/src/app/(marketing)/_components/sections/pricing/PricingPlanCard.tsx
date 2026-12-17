import { Check } from 'lucide-react';
import type { PricingPlan } from '../../data/pricing';
import { SIGNUP_PATH } from '../../data/navigation';
import { ButtonLink } from '../../ui/ButtonLink';
import { Reveal } from '../../ui/Reveal';
import { cx } from '@/shared/lib/cx';

interface PricingPlanCardProps {
  readonly plan: PricingPlan;
  readonly index: number;
}

export function PricingPlanCard({ plan, index }: PricingPlanCardProps) {
  const featured = plan.featured === true;

  return (
    <Reveal delay={index * 90} className="h-full">
      <article
        className={cx(
          'flex h-full flex-col rounded-2xl border p-6 sm:p-7',
          featured
            ? 'border-indigo-400/35 bg-[linear-gradient(180deg,rgba(99,102,241,0.11)_0%,#111114_30%)] shadow-[0_0_0_1px_rgba(99,102,241,0.1),0_40px_90px_-55px_rgba(99,102,241,0.55),inset_0_1px_0_rgba(255,255,255,0.05)]'
            : 'border-zinc-800/80 bg-[#111114] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-medium tracking-[-0.01em] text-zinc-50">
            {plan.name}
          </h3>
          {featured ? (
            <span className="inline-flex items-center rounded-full border border-indigo-400/25 bg-indigo-500/[0.12] px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-indigo-200">
              Most popular
            </span>
          ) : null}
        </div>

        <p className="mt-2.5 min-h-[2.5rem] text-[13px] leading-5 text-zinc-400">
          {plan.blurb}
        </p>

        <p className="mt-5 flex items-baseline gap-2">
          <span className="text-[2.75rem] font-semibold leading-none tracking-[-0.045em] text-zinc-50">
            {plan.price === '0' ? 'Free' : plan.price}
          </span>
          <span className="font-mono text-[10.5px] text-zinc-400">
            {plan.cadence}
          </span>
        </p>

        <div className="my-6 h-px bg-zinc-800/70" />

        <ul className="flex-1 space-y-3">
          {plan.features.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-[13px] leading-5 text-zinc-300"
            >
              <Check
                aria-hidden="true"
                size={14}
                strokeWidth={2.1}
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              {feature}
            </li>
          ))}
        </ul>

        <ButtonLink
          href={`${SIGNUP_PATH}?plan=${plan.id}`}
          variant={featured ? 'primary' : 'secondary'}
          size="lg"
          prefetch={false}
          className="mt-7 w-full"
        >
          {plan.ctaLabel}
        </ButtonLink>
      </article>
    </Reveal>
  );
}
