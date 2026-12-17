import { memo } from 'react';
import { IncidentUpdateForm } from '@/shared/features/incidents/components/IncidentUpdateForm';
import type { IncidentStatus } from '@/shared/features/incidents/schemas';

interface IncidentUpdateSectionProps {
  readonly incidentId: string;
  readonly currentStatus: IncidentStatus;
}

export const IncidentUpdateSection = memo(function IncidentUpdateSection({
  incidentId,
  currentStatus,
}: IncidentUpdateSectionProps) {
  return (
    <section
      aria-labelledby="incident-update-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <h2
        id="incident-update-heading"
        className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-50"
      >
        Post an update
      </h2>
      <p className="mt-1 text-[12.5px] leading-5 text-zinc-400">
        Add a note for your team and move the incident to its next status.
      </p>
      <div className="mt-4">
        <IncidentUpdateForm
          incidentId={incidentId}
          currentStatus={currentStatus}
        />
      </div>
    </section>
  );
});
