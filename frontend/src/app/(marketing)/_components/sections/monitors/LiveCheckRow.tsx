import { Check, TriangleAlert } from 'lucide-react';
import type { MonitoringCheck } from '../../data/monitoring';
import { cx } from '@/shared/lib/cx';

export function LiveCheckRow({ check }: { readonly check: MonitoringCheck }) {
  const Icon = check.icon;

  return (
    <li
      className={cx(
        'flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-xl border px-3.5 py-3 transition-colors sm:gap-x-4 sm:px-4',
        check.ok
          ? 'border-zinc-800/70 bg-[#0b0b0e]'
          : 'border-rose-500/25 bg-rose-500/[0.045]',
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'grid h-9 w-9 shrink-0 place-items-center rounded-lg border',
          check.ok
            ? 'border-zinc-800 bg-zinc-900/70 text-zinc-300'
            : 'border-rose-400/20 bg-rose-500/10 text-rose-300',
        )}
      >
        <Icon size={16} strokeWidth={1.7} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[11.5px] leading-5 text-zinc-100">
          {check.url}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] leading-4 text-zinc-400">
          <span>{check.name}</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span
            className={cx(
              'font-mono',
              check.ok ? 'text-zinc-400' : 'text-rose-300',
            )}
          >
            {check.detail}
          </span>
        </p>
      </div>

      <div className="flex w-full flex-row items-center justify-between gap-3 pl-12 min-[360px]:w-auto min-[360px]:flex-col min-[360px]:items-end min-[360px]:gap-1.5 min-[360px]:pl-0">
        <span
          className={cx(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium leading-none',
            check.ok
              ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
              : 'border-rose-400/25 bg-rose-500/10 text-rose-200',
          )}
        >
          {check.ok ? (
            <Check aria-hidden="true" size={10} strokeWidth={2.4} />
          ) : (
            <TriangleAlert aria-hidden="true" size={10} strokeWidth={2.2} />
          )}
          {check.code}
        </span>
        <span className="font-mono text-[10px] leading-none text-zinc-400">
          {check.latency}
        </span>
      </div>
    </li>
  );
}
