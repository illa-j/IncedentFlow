import { RefreshCw } from 'lucide-react';
import type { IncidentStatus } from '@/shared/features/incidents/schemas';

const STATUS_OPTIONS: readonly {
  readonly value: IncidentStatus | 'all';
  readonly label: string;
}[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'identified', label: 'Identified' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'resolved', label: 'Resolved' },
];

interface IncidentsToolbarProps {
  readonly statusFilter: IncidentStatus | 'all';
  readonly isFiltered: boolean;
  readonly onStatusChange: (status: IncidentStatus | 'all') => void;
  readonly onReset: () => void;
}

export function IncidentsToolbar({
  statusFilter,
  isFiltered,
  onStatusChange,
  onReset,
}: IncidentsToolbarProps) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <label htmlFor="incident-status-filter" className="sr-only">
        Filter incidents by status
      </label>
      <select
        id="incident-status-filter"
        value={statusFilter}
        onChange={(event) =>
          onStatusChange(event.target.value as IncidentStatus | 'all')
        }
        className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 transition-colors hover:border-zinc-700 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {isFiltered ? (
        <button
          type="button"
          onClick={onReset}
          className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-medium"
        >
          <RefreshCw aria-hidden="true" size={13} strokeWidth={2} />
          Reset
        </button>
      ) : null}
    </div>
  );
}
