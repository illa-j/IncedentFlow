'use client';

import { memo, useState } from 'react';
import type { MonitorRange } from '@/shared/features/monitors/schemas';
import { cx } from '@/shared/lib/cx';
import { MonitorChecksCard } from './MonitorChecksCard';
import { MonitorStatsCard } from './MonitorStatsCard';

const RANGE_OPTIONS: readonly {
  readonly value: MonitorRange;
  readonly label: string;
  readonly ariaLabel: string;
}[] = [
  { value: '1h', label: '1h', ariaLabel: 'Last hour' },
  { value: '24h', label: '24h', ariaLabel: 'Last 24 hours' },
  { value: '7d', label: '7d', ariaLabel: 'Last 7 days' },
  { value: '30d', label: '30d', ariaLabel: 'Last 30 days' },
];

export const MonitorHistorySection = memo(function MonitorHistorySection({
  monitorId,
}: {
  readonly monitorId: string;
}) {
  const [range, setRange] = useState<MonitorRange>('24h');

  return (
    <section aria-labelledby="monitor-history-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="monitor-history-heading"
            className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
          >
            Check history
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-zinc-400">
            Uptime, latency and raw checks for the selected range.
          </p>
        </div>
        <div
          role="group"
          aria-label="History range"
          className="inline-flex w-fit rounded-xl border border-zinc-800 bg-[#0b0b0e] p-1"
        >
          {RANGE_OPTIONS.map((option) => {
            const active = range === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRange(option.value)}
                aria-pressed={active}
                aria-label={`${option.label} — ${option.ariaLabel}`}
                className={cx(
                  'focus-ring rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition-colors',
                  active
                    ? 'bg-indigo-500/20 text-indigo-100'
                    : 'text-zinc-400 hover:text-zinc-100',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <MonitorStatsCard monitorId={monitorId} range={range} />
        <MonitorChecksCard monitorId={monitorId} range={range} />
      </div>
    </section>
  );
});
