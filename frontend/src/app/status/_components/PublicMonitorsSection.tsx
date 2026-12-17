import { memo } from 'react';
import type { PublicStatusMonitor } from '@/shared/features/status-pages/schemas';
import { PublicMonitorCard } from './PublicMonitorCard';

export const PublicMonitorsSection = memo(function PublicMonitorsSection({
  monitors,
}: {
  readonly monitors: readonly PublicStatusMonitor[];
}) {
  return (
    <section aria-labelledby="public-monitors-heading" className="mt-8">
      <h2
        id="public-monitors-heading"
        className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
      >
        Monitors
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-zinc-400">
        Current availability for the services listed on this page.
      </p>
      <div className="mt-4">
        {monitors.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
            This status page does not include any monitors yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {monitors.map((monitor) => (
              <PublicMonitorCard key={monitor.id} monitor={monitor} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
});
