'use client';

import { useIncident } from '@/shared/features/incidents/hooks';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { IncidentDetailError } from './incident-detail/IncidentDetailError';
import { IncidentDetailHeader } from './incident-detail/IncidentDetailHeader';
import { IncidentDetailLoading } from './incident-detail/IncidentDetailLoading';
import { IncidentTimelineSection } from './incident-detail/IncidentTimelineSection';
import { IncidentUpdateSection } from './incident-detail/IncidentUpdateSection';

export function IncidentDetailView({
  incidentId,
}: {
  readonly incidentId: string;
}) {
  const query = useIncident(incidentId);
  const incident = query.data;

  useDocumentTitle(
    incident ? `${incident.title} — IncidentFlow` : 'Incident — IncidentFlow',
  );

  if (query.isPending) {
    return <IncidentDetailLoading />;
  }

  if (query.isError || !incident) {
    return (
      <IncidentDetailError
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-7">
      <IncidentDetailHeader incident={incident} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
        <IncidentTimelineSection updates={incident.updates} />
        <IncidentUpdateSection
          incidentId={incident.id}
          currentStatus={incident.status}
        />
      </div>
    </div>
  );
}
