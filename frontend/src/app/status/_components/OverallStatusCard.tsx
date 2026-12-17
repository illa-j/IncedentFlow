'use client';

import { memo, useMemo } from 'react';
import { CircleAlert, Globe, ShieldCheck } from 'lucide-react';
import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { PublicStatusMonitor } from '@/shared/features/status-pages/schemas';

function overallSummary(monitors: readonly PublicStatusMonitor[]): {
  readonly tone: BadgeTone;
  readonly label: string;
  readonly description: string;
} {
  if (monitors.length === 0) {
    return {
      tone: 'neutral',
      label: 'No monitors',
      description: 'This status page does not include any monitors yet.',
    };
  }
  const down = monitors.filter((monitor) => monitor.status === 'down').length;
  const degraded = monitors.filter(
    (monitor) => monitor.status === 'degraded',
  ).length;
  const operational = monitors.filter(
    (monitor) => monitor.status === 'operational',
  ).length;
  const pending = monitors.filter(
    (monitor) => monitor.status === 'pending',
  ).length;

  if (down > 0) {
    return {
      tone: 'danger',
      label: 'Active outage',
      description: `${down} of ${monitors.length} monitored ${
        monitors.length === 1 ? 'service is' : 'services are'
      } currently down.`,
    };
  }
  if (degraded > 0) {
    return {
      tone: 'warning',
      label: 'Degraded performance',
      description: `${degraded} of ${monitors.length} monitored ${
        monitors.length === 1 ? 'service is' : 'services are'
      } experiencing failures.`,
    };
  }
  if (pending > 0) {
    return {
      tone: 'neutral',
      label: 'Checking status',
      description: `${pending} of ${monitors.length} monitored ${
        monitors.length === 1 ? 'service is' : 'services are'
      } waiting for their first check.`,
    };
  }
  return {
    tone: 'success',
    label: 'All systems operational',
    description:
      operational === monitors.length
        ? 'All monitored services are responding normally.'
        : 'No active outages are reported.',
  };
}

export const OverallStatusCard = memo(function OverallStatusCard({
  monitors,
}: {
  readonly monitors: readonly PublicStatusMonitor[];
}) {
  const summary = useMemo(() => overallSummary(monitors), [monitors]);
  const Icon =
    summary.tone === 'danger'
      ? CircleAlert
      : summary.tone === 'success'
        ? ShieldCheck
        : Globe;

  return (
    <section
      aria-label="Overall status"
      className="mt-7 rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <div className="flex flex-wrap items-start gap-3">
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300"
        >
          <Icon size={18} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50">
              Current status
            </h2>
            <Badge tone={summary.tone}>{summary.label}</Badge>
          </div>
          <p className="mt-1.5 text-[13px] leading-6 text-zinc-400">
            {summary.description}
          </p>
        </div>
      </div>
    </section>
  );
});
