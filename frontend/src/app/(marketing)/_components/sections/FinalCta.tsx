import { ArrowRight, Plus } from 'lucide-react';
import { ACCOUNT_LINKS } from '../data/navigation';
import { ButtonLink } from '../ui/ButtonLink';
import { Reveal } from '../ui/Reveal';

export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="border-t border-zinc-900/70 bg-canvas py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0f0f13] px-6 py-14 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_50px_120px_-70px_rgba(0,0,0,0.95)] sm:px-10 sm:py-16 lg:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute -top-1/2 left-1/2 h-[36rem] w-[48rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(99,102,241,0.2),rgba(16,185,129,0.05)_45%,transparent_70%)] blur-3xl" />
            </div>

            <div className="relative mx-auto max-w-2xl">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-indigo-300">
                Start in under a minute
              </p>
              <h2
                id="cta-heading"
                className="mt-5 text-balance text-[clamp(2.1rem,4.4vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-zinc-50"
              >
                Know before your users do.
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-pretty text-[15px] leading-7 text-zinc-400">
                Add your first endpoint, connect Telegram and get a public
                Status Page — no agents, no credit card.
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <ButtonLink
                  href={ACCOUNT_LINKS.signup}
                  variant="primary"
                  size="lg"
                  prefetch={false}
                >
                  <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
                  Create monitor
                </ButtonLink>
                <ButtonLink href="#status" variant="secondary" size="lg">
                  View Status Page
                  <ArrowRight
                    aria-hidden="true"
                    size={15}
                    strokeWidth={1.9}
                    className="text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-zinc-200"
                  />
                </ButtonLink>
              </div>

              <p className="mt-5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                5 free monitors · Telegram alerts included
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
