import { MONITORING_CHECKS } from '../../data/monitoring';
import { LiveCheckRow } from './LiveCheckRow';
import { Sparkline } from './Sparkline';

export function LiveChecksPanel() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#111114] shadow-[0_40px_90px_-50px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.035)]">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-800/70 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/50" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          </span>
          <h3 className="text-[13.5px] font-medium tracking-[-0.01em] text-zinc-100">
            Live checks
          </h3>
        </div>
        <span className="rounded-md border border-zinc-800 bg-zinc-950/60 px-2 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
          Example data
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center px-3 py-4 sm:px-4">
        <ul className="space-y-2" aria-label="Example HTTP monitor checks">
          {MONITORING_CHECKS.map((check) => (
            <LiveCheckRow key={check.url} check={check} />
          ))}
        </ul>
      </div>

      <div className="flex flex-col items-start gap-3 border-t border-zinc-800/70 px-5 py-4 min-[360px]:flex-row min-[360px]:items-end min-[360px]:justify-between min-[360px]:gap-4 sm:px-6">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Response time · 24h
          </p>
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-[19px] leading-none tracking-[-0.02em] text-zinc-100">
              86
            </span>
            <span className="font-mono text-[10px] text-zinc-400">ms avg</span>
          </p>
        </div>
        <Sparkline />
      </div>
    </div>
  );
}
