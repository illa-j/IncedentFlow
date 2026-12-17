import { INCIDENT_WORKFLOW_POINTS } from '../data/incidents';
import { FeaturePointItem } from '../ui/FeaturePointItem';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { TelegramMock } from './incidents/TelegramMock';

export function Incidents() {
  return (
    <section
      id="incidents"
      aria-labelledby="incidents-heading"
      tabIndex={-1}
      className="relative overflow-hidden border-t border-zinc-900/70 bg-canvas py-24 outline-none sm:py-28 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-1/4 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.07),transparent_66%)] blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
        <div className="lg:col-span-5">
          <Reveal>
            <SectionHeading
              id="incidents-heading"
              index="02"
              eyebrow="Incident response"
              title={
                <>
                  From alert to resolved,{' '}
                  <span className="text-zinc-500">
                    without leaving Telegram.
                  </span>
                </>
              }
              description="Every incident arrives with context and buttons, not just a ping. Acknowledge, update and resolve in the chat — the timeline, your team and the Status Page stay in sync."
            />
          </Reveal>

          <ul className="mt-9 space-y-6">
            {INCIDENT_WORKFLOW_POINTS.map((point, index) => (
              <FeaturePointItem key={point.title} point={point} index={index} />
            ))}
          </ul>
        </div>

        <Reveal delay={120} className="lg:col-span-7">
          <TelegramMock />
        </Reveal>
      </div>
    </section>
  );
}
