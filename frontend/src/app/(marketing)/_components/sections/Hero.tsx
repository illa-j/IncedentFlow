import { ArrowRight, Plus } from 'lucide-react';
import { ButtonLink } from '../ui/ButtonLink';
import { HeroVisual } from './HeroVisual';
import { ACCOUNT_LINKS } from '../data/navigation';

export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-zinc-900"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_60%_at_58%_-4%,#18181f_0%,#0d0d11_46%,#09090b_82%)]" />
        <div className="absolute -right-[12%] top-[-18%] h-[42rem] w-[52rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.13),rgba(16,185,129,0.035)_46%,transparent_70%)] blur-3xl" />
        <div className="absolute bottom-[-24%] left-[22%] h-[28rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.07),transparent_68%)] blur-3xl" />
        <div className="bg-noise absolute inset-0 opacity-[0.022] mix-blend-soft-light" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-zinc-700/70 to-transparent" />
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:min-h-[calc(100svh-4rem-2px)] lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-12 lg:pt-12 xl:gap-12">
        <div className="relative z-10 lg:col-span-6 xl:col-span-5">
          <h1
            id="hero-heading"
            className="text-[clamp(2rem,8.2vw,3.15rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-zinc-50 sm:text-[3.25rem] lg:text-[clamp(2.4rem,3.3vw,3.45rem)]"
          >
            <span className="reveal reveal-delay-1 block">
              Site or API down?
            </span>
            <span className="reveal reveal-delay-2 mt-1 block text-zinc-300">
              You already know.
            </span>
            <span className="reveal reveal-delay-3 mt-1 block">
              Resolve it in <span className="text-indigo-300">Telegram.</span>
            </span>
          </h1>

          <p className="reveal reveal-delay-3 mt-6 max-w-[31rem] text-pretty text-[15px] leading-[1.75] text-zinc-400 sm:mt-7 sm:text-[15.5px]">
            <span className="text-zinc-200">Scheduled HTTP checks</span>, an
            automatic <span className="text-zinc-200">Status Page</span>, and{' '}
            <span className="whitespace-nowrap">one-tap</span> incident
            management in Telegram.
          </p>

          <div className="reveal reveal-delay-4 mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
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

          <div className="reveal reveal-delay-5 mt-9 max-w-[35rem] border-y border-zinc-800/70 py-4">
            <ul
              aria-label="Key capabilities"
              className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[11px] font-medium text-zinc-400 sm:grid sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-zinc-800/70"
            >
              <li className="whitespace-nowrap sm:px-3 sm:first:pl-0">
                <span className="font-mono text-[11px] text-zinc-200">30s</span>{' '}
                min interval
              </li>
              <li className="whitespace-nowrap sm:px-3">
                <span className="text-zinc-200">Telegram</span> alerts
              </li>
              <li className="whitespace-nowrap sm:px-3 sm:last:pr-0">
                Public <span className="text-zinc-200">Status Page</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="relative z-10 lg:col-span-6 xl:col-span-7">
          <HeroVisual />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent"
      />
    </section>
  );
}
