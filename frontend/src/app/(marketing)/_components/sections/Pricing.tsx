import { PRICING_PLANS } from '../data/pricing';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { PricingPlanCard } from './pricing/PricingPlanCard';

export function Pricing() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      tabIndex={-1}
      className="relative overflow-hidden border-t border-zinc-900/70 bg-canvas py-24 outline-none sm:py-28 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[32rem] w-[48rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(99,102,241,0.09),transparent_68%)] blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Reveal>
          <SectionHeading
            id="pricing-heading"
            index="04"
            eyebrow="Pricing"
            align="center"
            title={
              <>
                Start free.{' '}
                <span className="text-zinc-500">Scale when it matters.</span>
              </>
            }
            description="Every plan includes Telegram alerts, scheduled HTTP checks and a public Status Page. No credit card required to start."
          />
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-[72rem] gap-4 lg:mt-16 lg:grid-cols-3 lg:gap-5">
          {PRICING_PLANS.map((plan, index) => (
            <PricingPlanCard key={plan.id} plan={plan} index={index} />
          ))}
        </div>

        <p className="mt-7 text-center font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
          Prices in Telegram Stars · One-time 30-day access · No auto-renewal
        </p>
      </div>
    </section>
  );
}
