import { memo } from 'react';
import type { PublicStatusIncident } from '@/shared/features/status-pages/schemas';
import { PublicIncidentCard } from './PublicIncidentCard';

export const PublicActiveIncidentsSection = memo(
  function PublicActiveIncidentsSection({
    incidents,
  }: {
    readonly incidents: readonly PublicStatusIncident[];
  }) {
    return (
      <section
        aria-labelledby="public-active-incidents-heading"
        className="mt-8"
      >
        <h2
          id="public-active-incidents-heading"
          className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
        >
          Active incidents
        </h2>
        <p className="mt-1 text-[13px] leading-5 text-zinc-400">
          Ongoing issues with updates from the IncidentFlow team.
        </p>
        <div className="mt-4">
          {incidents.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-zinc-800 px-4 py-6 text-center text-[12.5px] leading-5 text-zinc-400">
              No active incidents. All clear.
            </p>
          ) : (
            <ul className="space-y-3">
              {incidents.map((incident) => (
                <PublicIncidentCard key={incident.id} incident={incident} />
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  },
);
