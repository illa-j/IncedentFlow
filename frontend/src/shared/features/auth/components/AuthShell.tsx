import Link from 'next/link';
import {
  ArrowLeft,
  Globe2,
  RefreshCw,
  Send,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/shared/components/layout/Logo';
import { cx } from '@/shared/lib/cx';

type AuthMode = 'signin' | 'signup';

interface AuthShellProps {
  readonly mode: AuthMode;
  readonly children: ReactNode;
}

interface AsideCopy {
  readonly label: string;
  readonly chip: string;
  readonly title: string;
  readonly description: string;
}

const ASIDE_COPY: Record<AuthMode, AsideCopy> = {
  signin: {
    label: 'Inside IncidentFlow',
    chip: 'Uptime monitoring',
    title: 'Your on-call desk, one tab away.',
    description:
      'Pick up where you left off — monitors, incidents and your Status Page in one place.',
  },
  signup: {
    label: 'Why IncidentFlow',
    chip: '5 free monitors',
    title: 'Know before your users do.',
    description:
      'Create your account, add your first endpoint and let Telegram handle the rest.',
  },
};

interface AsidePoint {
  readonly icon: LucideIcon;
  readonly tone: 'indigo' | 'emerald';
  readonly title: string;
  readonly description: string;
}

const ASIDE_POINTS: readonly AsidePoint[] = [
  {
    icon: Globe2,
    tone: 'indigo',
    title: 'Scheduled HTTP checks',
    description:
      'Know the second a site or API goes down — checks run automatically around the clock.',
  },
  {
    icon: Send,
    tone: 'emerald',
    title: 'Resolve in Telegram',
    description:
      'Rich alerts with one-tap actions keep the whole incident in the chat.',
  },
  {
    icon: RefreshCw,
    tone: 'indigo',
    title: 'A Status Page that updates itself',
    description:
      'Every incident and resolution flows to a public page customers can trust.',
  },
] as const;

const ASIDE_STATS = [
  { value: '30s', label: 'minimum interval' },
  { value: '0', label: 'agents to install' },
  { value: '1 tap', label: 'to resolve' },
] as const;

export function AuthShell({ mode, children }: AuthShellProps) {
  const copy = ASIDE_COPY[mode];
  const year = new Date().getFullYear();

  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-40 -top-48 h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.12),transparent_66%)] blur-3xl" />
        <div className="absolute -bottom-56 right-[-10%] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.065),transparent_66%)] blur-3xl" />
        <div className="bg-noise absolute inset-0 opacity-[0.022] mix-blend-soft-light" />
      </div>

      <a href="#auth-main" className="skip-link">
        Skip to content
      </a>

      <header className="relative z-10">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="focus-ring flex items-center gap-2.5 rounded-md text-zinc-50"
          >
            <Logo className="flex items-center gap-2.5" />
            <span className="sr-only"> — home</span>
          </Link>

          <Link
            href="/"
            className="focus-ring inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.9} />
            Back to home
          </Link>
        </div>
      </header>

      <main
        id="auth-main"
        tabIndex={-1}
        className="relative z-10 flex flex-1 items-center outline-none"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:py-12">
          <div className="flex w-full justify-center lg:col-span-5 lg:justify-start">
            {children}
          </div>

          <aside className="relative hidden overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0f0f13] p-8 shadow-[0_50px_120px_-70px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-10 lg:col-span-6 lg:col-start-7 lg:flex lg:flex-col lg:justify-between lg:self-stretch xl:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.2),transparent_66%)] blur-3xl" />
              <div className="absolute -bottom-28 -left-16 h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.1),transparent_66%)] blur-2xl" />
            </div>

            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                  {copy.label}
                </p>
                <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-zinc-400">
                  <span
                    aria-hidden="true"
                    className="status-pulse relative h-1.5 w-1.5 rounded-full bg-operational"
                  />
                  {copy.chip}
                </span>
              </div>

              <h2 className="mt-7 max-w-[22ch] text-balance text-[clamp(2.1rem,3.4vw,3.1rem)] font-semibold leading-[1.07] tracking-[-0.04em] text-zinc-50">
                {copy.title}
              </h2>
              <p className="mt-5 max-w-[34rem] text-pretty text-[15px] leading-[1.75] text-zinc-400">
                {copy.description}
              </p>

              <ul className="mt-9 space-y-5">
                {ASIDE_POINTS.map((point) => {
                  const Icon = point.icon;

                  return (
                    <li key={point.title} className="flex gap-4">
                      <span
                        aria-hidden="true"
                        className={cx(
                          'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border',
                          point.tone === 'emerald'
                            ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
                            : 'border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300',
                        )}
                      >
                        <Icon size={16} strokeWidth={1.7} />
                      </span>
                      <div>
                        <h3 className="text-[14.5px] font-medium tracking-[-0.01em] text-zinc-100">
                          {point.title}
                        </h3>
                        <p className="mt-1.5 max-w-[30rem] text-[13.5px] leading-6 text-zinc-400">
                          {point.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <dl className="relative mt-10 grid grid-cols-3 divide-x divide-zinc-800/70 border-t border-zinc-800/70 pt-6">
              {ASIDE_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col-reverse gap-1.5 px-4 first:pl-0 last:pr-0 sm:px-5"
                >
                  <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                    {stat.label}
                  </dt>
                  <dd className="font-mono text-[22px] leading-none tracking-[-0.02em] text-zinc-100">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </main>

      <footer className="relative z-10 border-t border-zinc-900/70">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <p className="font-mono text-[10px] leading-4 text-zinc-400">
            © {year} IncidentFlow. All rights reserved.
          </p>
          <p className="font-mono text-[10px] leading-4 text-zinc-400 sm:text-right">
            HTTP checks · Telegram incidents · Public Status Page
          </p>
        </div>
      </footer>
    </div>
  );
}
