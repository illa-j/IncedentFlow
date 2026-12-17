import { Check } from 'lucide-react';

export function StatusPreviewIncident() {
  return (
    <div className="mt-6">
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
        Recent incidents
      </p>
      <div className="mt-2.5 rounded-xl border border-zinc-800/70 bg-zinc-950/40 px-4 py-3.5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
          >
            <Check size={11} strokeWidth={2.4} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-medium tracking-[-0.01em] text-zinc-200">
              Elevated webhook errors
            </p>
            <p className="mt-1 font-mono text-[10px] text-zinc-400">
              Resolved in 4m 12s · Today, 14:32 UTC
            </p>
          </div>
          <span className="hidden shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-emerald-300 sm:inline-flex">
            Resolved
          </span>
        </div>
      </div>
    </div>
  );
}
