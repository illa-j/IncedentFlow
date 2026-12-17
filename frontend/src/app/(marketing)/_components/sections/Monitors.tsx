import { MONITORING_FEATURES } from '../data/monitoring';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { LiveChecksPanel } from './monitors/LiveChecksPanel';
import { MonitoringFeatureCard } from './monitors/MonitoringFeatureCard';

export function Monitors() {
  return (
    <section
      id="monitors"
      aria-labelledby="monitors-heading"
      tabIndex={-1}
      className="relative overflow-hidden bg-canvas py-24 outline-none sm:py-28 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-16 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.065),transparent_66%)] blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Reveal>
          <SectionHeading
            id="monitors-heading"
            index="01"
            eyebrow="Monitoring"
            title={
              <>
                See what your users see.{' '}
                <span className="text-zinc-500">
                  Check it on your schedule.
                </span>
              </>
            }
            description="Black-box HTTP checks on a schedule you control. No agents, no instrumentation — just the endpoint your users actually hit."
          />
        </Reveal>

        <div className="mt-12 grid gap-4 lg:mt-16 lg:grid-cols-12 lg:gap-5">
          <Reveal className="h-full lg:col-span-7">
            <LiveChecksPanel />
          </Reveal>

          <div className="grid h-full gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:gap-5">
            {MONITORING_FEATURES.map((feature, index) => (
              <MonitoringFeatureCard
                key={feature.title}
                feature={feature}
                index={index}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
