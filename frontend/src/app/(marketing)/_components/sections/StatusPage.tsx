import { STATUS_POINTS } from '../data/status-page';
import { FeaturePointItem } from '../ui/FeaturePointItem';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { StatusPreview } from './status-page/StatusPreview';

export function StatusPageSection() {
  return (
    <section
      id="status"
      aria-labelledby="status-heading"
      tabIndex={-1}
      className="relative overflow-hidden border-t border-zinc-900/70 bg-canvas py-24 outline-none sm:py-28 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/4 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.055),transparent_66%)] blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
        <div className="lg:order-2 lg:col-span-5">
          <Reveal>
            <SectionHeading
              id="status-heading"
              index="03"
              eyebrow="Public Status Page"
              title={
                <>
                  A Status Page that{' '}
                  <span className="text-zinc-500">updates itself.</span>
                </>
              }
              description="Turn every incident into clear communication. Your public page reflects real status the moment something changes — no manual edits, no stale banners."
            />
          </Reveal>

          <ul className="mt-9 space-y-6">
            {STATUS_POINTS.map((point, index) => (
              <FeaturePointItem key={point.title} point={point} index={index} />
            ))}
          </ul>
        </div>

        <Reveal delay={120} className="lg:order-1 lg:col-span-7">
          <StatusPreview />
        </Reveal>
      </div>
    </section>
  );
}
