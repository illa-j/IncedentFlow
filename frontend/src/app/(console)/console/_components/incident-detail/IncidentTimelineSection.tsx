import { memo } from 'react';
import { IncidentTimeline } from '@/shared/features/incidents/components/IncidentTimeline';
import type { IncidentUpdate } from '@/shared/features/incidents/schemas';

export const IncidentTimelineSection = memo(function IncidentTimelineSection({
  updates,
}: {
  readonly updates: readonly IncidentUpdate[];
}) {
  return (
    <section aria-labelledby="incident-timeline-heading">
      <h2
        id="incident-timeline-heading"
        className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
      >
        Timeline
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-zinc-400">
        Every status change and note, newest last.
      </p>
      <div className="mt-4">
        <IncidentTimeline updates={updates} />
      </div>
    </section>
  );
});
