import Link from 'next/link';
import { RefreshCw, SearchX, Siren } from 'lucide-react';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import type { Incident } from '@/shared/features/incidents/schemas';
import { IncidentCard } from './IncidentCard';

interface IncidentsListSectionProps {
  readonly incidents: readonly Incident[];
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isFetching: boolean;
  readonly error: unknown;
  readonly isFiltered: boolean;
  readonly onRetry: () => void;
  readonly onResetFilter: () => void;
}

export function IncidentsListSection({
  incidents,
  isPending,
  isError,
  isFetching,
  error,
  isFiltered,
  onRetry,
  onResetFilter,
}: IncidentsListSectionProps) {
  return (
    <section
      aria-label="Incident list"
      aria-busy={isFetching || undefined}
      className="mt-4"
    >
      {isPending ? (
        <div className="space-y-3">
          <span className="sr-only">Loading incidents…</span>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Couldn't load incidents"
          message={
            error instanceof Error
              ? error.message
              : 'Unable to load incidents. Please try again.'
          }
          onRetry={onRetry}
        />
      ) : incidents.length === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={SearchX}
            title="No incidents with this status."
            description="Try another status filter to see the rest of the incident history."
            action={
              <button
                type="button"
                onClick={onResetFilter}
                className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium"
              >
                <RefreshCw aria-hidden="true" size={14} strokeWidth={2} />
                Reset filter
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={Siren}
            title="No incidents yet."
            description="When a monitor crosses its failure threshold, IncidentFlow opens an incident here and alerts you in Telegram."
            action={
              <Link
                href="/console"
                className="btn-primary focus-ring inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-[13px] font-medium"
              >
                View monitors
              </Link>
            }
          />
        )
      ) : (
        <ul className="space-y-3">
          {incidents.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </ul>
      )}
    </section>
  );
}
