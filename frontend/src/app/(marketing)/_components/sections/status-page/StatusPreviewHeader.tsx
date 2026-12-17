import { CircleCheck, Lock } from 'lucide-react';

export function StatusPreviewHeader() {
  return (
    <>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-zinc-800/70 px-4 py-3">
        <div aria-hidden="true" className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
        </div>
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-md border border-zinc-800/80 bg-zinc-950/70 px-3 py-1 font-mono text-[10px] text-zinc-300">
          <Lock aria-hidden="true" size={9} strokeWidth={2} />
          status.acme.dev
        </div>
        <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
          Preview
        </span>
      </div>

      <div className="px-4 pt-5 sm:px-7 sm:pt-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-zinc-900/80 text-[12px] font-semibold text-zinc-100">
            A
          </span>
          <div>
            <p className="text-[14px] font-semibold tracking-[-0.015em] text-zinc-50">
              Acme Cloud
            </p>
            <p className="mt-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
              Status Page
            </p>
          </div>
          <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-1.5 text-[11px] font-medium text-emerald-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-400"
            />
            All systems operational
          </span>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.045] px-4 py-3.5">
          <CircleCheck
            aria-hidden="true"
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0 text-emerald-400"
          />
          <div>
            <p className="text-[13px] font-medium text-zinc-100">
              All systems are operating normally.
            </p>
            <p className="mt-1 font-mono text-[10px] text-zinc-400">
              Updated 2 min ago · 99.98% uptime over 90 days
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
