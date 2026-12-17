'use client';

import { memo, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { useMonitors } from '@/shared/features/monitors/hooks';
import {
  useAttachStatusPageMonitor,
  useDetachStatusPageMonitor,
} from '@/shared/features/status-pages/hooks';
import { StatusPageAddMonitorForm } from './StatusPageAddMonitorForm';
import { StatusPageMonitorsList } from './StatusPageMonitorsList';

export interface StatusPageMonitorsSectionProps {
  readonly pageId: string;
  readonly monitorIds: readonly string[];
}

/**
 * Compares attached IDs by value so editing a page title or visibility (which
 * returns a fresh monitor_ids array with the same contents) does not rerender
 * this section.
 */
export function areStatusPageMonitorsPropsEqual(
  previous: StatusPageMonitorsSectionProps,
  next: StatusPageMonitorsSectionProps,
): boolean {
  if (previous.pageId !== next.pageId) return false;
  if (previous.monitorIds === next.monitorIds) return true;
  if (previous.monitorIds.length !== next.monitorIds.length) return false;
  return previous.monitorIds.every(
    (monitorId, index) => monitorId === next.monitorIds[index],
  );
}

export const StatusPageMonitorsSection = memo(
  function StatusPageMonitorsSection({
    pageId,
    monitorIds,
  }: StatusPageMonitorsSectionProps) {
    const [selectedMonitorId, setSelectedMonitorId] = useState('');
    const [feedback, setFeedback] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const monitorsQuery = useMonitors();
    const attachMutation = useAttachStatusPageMonitor(pageId);
    const detachMutation = useDetachStatusPageMonitor(pageId);
    const monitors = monitorsQuery.data ?? [];

    const monitorsById = new Map(
      monitors.map((monitor) => [monitor.id, monitor]),
    );
    const attachedMonitors = monitorIds
      .map((monitorId) => monitorsById.get(monitorId))
      .filter((monitor): monitor is NonNullable<typeof monitor> =>
        Boolean(monitor),
      );
    const availableMonitors = monitors.filter(
      (monitor) => !monitorIds.includes(monitor.id),
    );

    const handleAttach = async () => {
      if (!selectedMonitorId) return;
      setFeedback(null);
      setActionError(null);
      try {
        await attachMutation.mutateAsync(selectedMonitorId);
        setSelectedMonitorId('');
        setFeedback('Monitor attached to status page.');
      } catch (error) {
        setActionError(
          error instanceof Error ? error.message : 'Unable to attach monitor.',
        );
      }
    };

    const handleDetach = async (monitorId: string) => {
      setFeedback(null);
      setActionError(null);
      try {
        await detachMutation.mutateAsync(monitorId);
        setFeedback('Monitor detached from status page.');
      } catch (error) {
        setActionError(
          error instanceof Error ? error.message : 'Unable to detach monitor.',
        );
      }
    };

    return (
      <section aria-labelledby="status-page-monitors-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="status-page-monitors-heading"
              className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
            >
              Monitors on this page
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-zinc-400">
              Public visitors see each monitor&apos;s current status, uptime and
              latency.
            </p>
          </div>
          <span className="font-mono text-[10.5px] text-zinc-400">
            {monitorIds.length} attached
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-zinc-800/80 bg-[#111114] p-5">
          {feedback ? (
            <p
              role="status"
              className="mb-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-emerald-200"
            >
              {feedback}
            </p>
          ) : null}
          {actionError ? (
            <p
              role="alert"
              className="mb-4 flex items-start gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-rose-200"
            >
              <CircleAlert
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="mt-0.5 shrink-0"
              />
              {actionError}
            </p>
          ) : null}

          <StatusPageMonitorsList
            attachedMonitors={attachedMonitors}
            isPending={monitorsQuery.isPending}
            isError={monitorsQuery.isError}
            error={monitorsQuery.error}
            isDetaching={detachMutation.isPending}
            onRetry={() => void monitorsQuery.refetch()}
            onDetach={(monitorId) => void handleDetach(monitorId)}
          />

          <StatusPageAddMonitorForm
            availableMonitors={availableMonitors}
            totalMonitors={monitors.length}
            monitorsReady={monitorsQuery.isSuccess}
            selectedMonitorId={selectedMonitorId}
            isAttaching={attachMutation.isPending}
            onSelect={setSelectedMonitorId}
            onAttach={() => void handleAttach()}
          />
        </div>
      </section>
    );
  },
  areStatusPageMonitorsPropsEqual,
);
