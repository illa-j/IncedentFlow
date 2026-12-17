'use client';

import { memo } from 'react';
import {
  CircleAlert,
  Loader2,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { DeleteMonitorSheet } from '@/shared/features/monitors/components/DeleteMonitorSheet';
import { EditMonitorSheet } from '@/shared/features/monitors/components/EditMonitorSheet';
import { MonitorStatusBadge } from '@/shared/features/monitors/components/MonitorStatusBadge';
import type { MonitorDetail } from '@/shared/features/monitors/schemas';
import { BackToMonitorsLink } from './BackToMonitorsLink';
import { MonitorStatsGrid } from './MonitorStatsGrid';
import { useMonitorActions } from './useMonitorActions';

interface MonitorOverviewProps {
  readonly monitor: MonitorDetail;
  readonly monitorId: string;
}

export const MonitorOverview = memo(function MonitorOverview({
  monitor,
  monitorId,
}: MonitorOverviewProps) {
  const actions = useMonitorActions(monitorId, monitor);

  return (
    <div>
      <BackToMonitorsLink />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="break-words text-balance text-[clamp(1.9rem,3vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
              {monitor.name}
            </h1>
            <MonitorStatusBadge status={monitor.status} />
            {!monitor.is_active ? <Badge tone="neutral">Paused</Badge> : null}
          </div>
          <p className="mt-2 break-all font-mono text-[12px] leading-5 text-zinc-400">
            {monitor.url}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={actions.openEdit}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
          >
            <Pencil aria-hidden="true" size={14} strokeWidth={2} />
            Edit monitor
          </button>
          <button
            type="button"
            onClick={() => void actions.handleTriggerCheck()}
            disabled={actions.isChecking || !monitor.is_active}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {actions.isChecking ? (
              <Loader2
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="animate-spin"
              />
            ) : (
              <RefreshCw aria-hidden="true" size={14} strokeWidth={2} />
            )}
            Run check now
          </button>
          <button
            type="button"
            onClick={() => void actions.handleToggleActive()}
            disabled={actions.isUpdating}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {monitor.is_active ? (
              <Pause aria-hidden="true" size={14} strokeWidth={2} />
            ) : (
              <Play aria-hidden="true" size={14} strokeWidth={2} />
            )}
            {monitor.is_active ? 'Pause monitoring' : 'Resume monitoring'}
          </button>
          <button
            type="button"
            onClick={actions.openDelete}
            className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/30 bg-rose-500/[0.06] px-4 text-[12.5px] font-medium text-rose-200 transition-colors hover:border-rose-400/50 hover:bg-rose-500/[0.12]"
          >
            <Trash2 aria-hidden="true" size={14} strokeWidth={2} />
            Delete monitor
          </button>
        </div>
      </div>

      {actions.actionMessage ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-emerald-200"
        >
          {actions.actionMessage}
        </p>
      ) : null}
      {actions.actionError ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-rose-200"
        >
          <CircleAlert
            aria-hidden="true"
            size={14}
            strokeWidth={2}
            className="mt-0.5 shrink-0"
          />
          {actions.actionError}
        </p>
      ) : null}

      <MonitorStatsGrid monitor={monitor} />

      {monitor.last_error ? (
        <p className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-3 font-mono text-[11.5px] leading-5 text-amber-200">
          Last error: {monitor.last_error}
        </p>
      ) : null}

      <EditMonitorSheet
        monitor={monitor}
        open={actions.editOpen}
        onOpenChange={actions.setEditOpen}
        onUpdated={actions.handleUpdated}
      />
      <DeleteMonitorSheet
        monitor={monitor}
        open={actions.deleteOpen}
        onOpenChange={actions.handleDeleteOpenChange}
        onConfirm={actions.handleDeleteConfirm}
        pending={actions.isDeleting}
        error={actions.deleteError}
      />
    </div>
  );
});
