'use client';

import { useEffect } from 'react';
import { useMonitor } from '@/shared/features/monitors/hooks';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { MonitorDetailError } from './monitor-detail/MonitorDetailError';
import { MonitorDetailLoading } from './monitor-detail/MonitorDetailLoading';
import { MonitorHistorySection } from './monitor-detail/MonitorHistorySection';
import { MonitorIncidentsSection } from './monitor-detail/MonitorIncidentsSection';
import { MonitorOverview } from './monitor-detail/MonitorOverview';

export function MonitorDetailView({
  monitorId,
}: {
  readonly monitorId: string;
}) {
  const monitorQuery = useMonitor(monitorId);
  const rememberMonitor = useWorkspaceStore((state) => state.rememberMonitor);
  const monitor = monitorQuery.data;

  useDocumentTitle(
    monitor ? `${monitor.name} — IncidentFlow` : 'Monitor — IncidentFlow',
  );

  const monitorName = monitor?.name;
  const monitorRecordId = monitor?.id;
  useEffect(() => {
    if (monitorRecordId && monitorName) {
      rememberMonitor({ id: monitorRecordId, name: monitorName });
    }
  }, [monitorRecordId, monitorName, rememberMonitor]);

  if (monitorQuery.isPending) {
    return <MonitorDetailLoading />;
  }

  if (monitorQuery.isError || !monitor) {
    return (
      <MonitorDetailError
        error={monitorQuery.error}
        onRetry={() => void monitorQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <MonitorOverview monitor={monitor} monitorId={monitorId} />
      <MonitorHistorySection monitorId={monitorId} />
      <MonitorIncidentsSection monitorId={monitorId} />
    </div>
  );
}
