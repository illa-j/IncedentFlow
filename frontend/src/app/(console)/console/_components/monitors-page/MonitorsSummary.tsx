'use client';

import { memo, useMemo } from 'react';
import { useMonitors } from '@/shared/features/monitors/hooks';
import { StatCard } from './StatCard';

interface MonitorsSummaryValues {
  readonly total: number;
  readonly operational: number;
  readonly attention: number;
}

export const MonitorsSummary = memo(function MonitorsSummary() {
  // Summary always describes every monitor, not just the filtered subset.
  const query = useMonitors();
  const summary = useMemo<MonitorsSummaryValues>(() => {
    const monitors = query.data ?? [];
    return {
      total: monitors.length,
      operational: monitors.filter(
        (monitor) => monitor.status === 'operational',
      ).length,
      attention: monitors.filter(
        (monitor) => monitor.status === 'degraded' || monitor.status === 'down',
      ).length,
    };
  }, [query.data]);

  if (!query.data || query.data.length === 0) return null;

  return (
    <dl className="mt-6 grid gap-3 sm:grid-cols-3">
      <StatCard label="Total monitors" value={String(summary.total)} />
      <StatCard label="Operational" value={String(summary.operational)} />
      <StatCard label="Needs attention" value={String(summary.attention)} />
    </dl>
  );
});
