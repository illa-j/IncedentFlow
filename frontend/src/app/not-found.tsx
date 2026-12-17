import Link from 'next/link';
import type { Metadata } from 'next';
import { Logo } from '@/shared/components/layout/Logo';

export const metadata: Metadata = {
  title: 'Page not found — IncidentFlow',
};

export default function NotFound() {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-canvas px-5 py-16 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-18rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.12),transparent_66%)] blur-3xl" />
        <div className="bg-noise absolute inset-0 opacity-[0.022] mix-blend-soft-light" />
      </div>

      <div className="relative flex flex-col items-center">
        <Link
          href="/"
          className="focus-ring inline-flex items-center gap-2.5 rounded-md text-zinc-50"
        >
          <Logo className="flex items-center gap-2.5" />
          <span className="sr-only"> — home</span>
        </Link>
        <p className="mt-10 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-indigo-300">
          404
        </p>
        <h1 className="mt-4 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-zinc-50">
          Page not found.
        </h1>
        <p className="mt-4 max-w-md text-pretty text-[14px] leading-6 text-zinc-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/"
            className="btn-primary focus-ring inline-flex h-11 items-center justify-center rounded-[10px] px-5 text-[13.5px] font-medium"
          >
            Back to home
          </Link>
          <Link
            href="/console"
            className="btn-secondary focus-ring inline-flex h-11 items-center justify-center rounded-[10px] px-5 text-[13.5px] font-medium"
          >
            Open console
          </Link>
        </div>
      </div>
    </main>
  );
}
