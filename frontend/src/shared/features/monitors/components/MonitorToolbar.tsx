'use client';

import { memo, useEffect, useRef } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { MONITOR_SEARCH_DEBOUNCE_MS, useMonitorFilters } from '../hooks';
import { useWorkspaceStore } from '../store/workspace-store';
import type { MonitorStatus } from '../schemas';

const STATUS_OPTIONS: readonly {
  readonly value: MonitorStatus | 'all';
  readonly label: string;
}[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'operational', label: 'Operational' },
  { value: 'degraded', label: 'Degraded' },
  { value: 'down', label: 'Down' },
  { value: 'pending', label: 'Pending' },
];

export const MonitorToolbar = memo(function MonitorToolbar() {
  const { status, query, isFiltered, setStatus, setQuery, reset } =
    useMonitorFilters();
  const resetCount = useWorkspaceStore(
    (state) => state.monitorFiltersResetCount,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<number | null>(null);

  // Keep the uncontrolled input in sync with external query changes
  // (persisted hydration, Reset filters button in the empty state).
  useEffect(() => {
    const input = inputRef.current;
    if (input && input.value !== query) input.value = query;
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [query, resetCount]);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const handleReset = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (inputRef.current) inputRef.current.value = '';
    reset();
  };

  const handleQueryChange = (value: string) => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setQuery(value);
    }, MONITOR_SEARCH_DEBOUNCE_MS);
  };

  return (
    <div
      role="search"
      aria-label="Filter monitors"
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor="monitor-search" className="sr-only">
          Search monitors
        </label>
        <Search
          aria-hidden="true"
          size={15}
          strokeWidth={1.9}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          ref={inputRef}
          id="monitor-search"
          type="search"
          defaultValue={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Search monitors by name or URL…"
          className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] pl-9 pr-3 text-[13px] text-zinc-100 transition-colors placeholder:text-zinc-400 hover:border-zinc-700 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="monitor-status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="monitor-status-filter"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as MonitorStatus | 'all')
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
            onClick={handleReset}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-medium"
          >
            <RotateCcw aria-hidden="true" size={13} strokeWidth={2} />
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
});
