import { memo } from 'react';
import { Loader2, Plus } from 'lucide-react';
import type { Monitor } from '@/shared/features/monitors/schemas';

interface StatusPageAddMonitorFormProps {
  readonly availableMonitors: readonly Monitor[];
  readonly totalMonitors: number;
  readonly monitorsReady: boolean;
  readonly selectedMonitorId: string;
  readonly isAttaching: boolean;
  readonly onSelect: (monitorId: string) => void;
  readonly onAttach: () => void;
}

export const StatusPageAddMonitorForm = memo(function StatusPageAddMonitorForm({
  availableMonitors,
  totalMonitors,
  monitorsReady,
  selectedMonitorId,
  isAttaching,
  onSelect,
  onAttach,
}: StatusPageAddMonitorFormProps) {
  return (
    <div className="mt-5 border-t border-zinc-800/70 pt-5">
      <h3 className="text-[13.5px] font-medium text-zinc-100">Add a monitor</h3>
      <p className="mt-1 text-[12px] leading-5 text-zinc-400">
        Only your own monitors that are not already on this page can be
        attached.
      </p>
      {monitorsReady && availableMonitors.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-zinc-400">
          {totalMonitors === 0
            ? 'You have no monitors yet. Create one from the Monitors page first.'
            : 'All of your monitors are already attached to this page.'}
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="status-page-add-monitor"
              className="mb-1.5 block text-[12.5px] font-medium text-zinc-200"
            >
              Monitor
            </label>
            <select
              id="status-page-add-monitor"
              value={selectedMonitorId}
              onChange={(event) => onSelect(event.target.value)}
              disabled={isAttaching}
              className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 transition-colors hover:border-zinc-700 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25 disabled:opacity-60"
            >
              <option value="">Select a monitor…</option>
              {availableMonitors.map((monitor) => (
                <option key={monitor.id} value={monitor.id}>
                  {monitor.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onAttach}
            disabled={!selectedMonitorId || isAttaching}
            className="btn-primary focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isAttaching ? (
              <Loader2
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="animate-spin"
              />
            ) : (
              <Plus aria-hidden="true" size={14} strokeWidth={2.2} />
            )}
            {isAttaching ? 'Attaching…' : 'Attach monitor'}
          </button>
        </div>
      )}
    </div>
  );
});
