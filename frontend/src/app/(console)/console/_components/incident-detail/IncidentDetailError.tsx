import { ErrorState } from '@/shared/components/ui/ErrorState';
import { ApiError } from '@/shared/lib/api-client';
import { BackToIncidentsLink } from './BackToIncidentsLink';

interface IncidentDetailErrorProps {
  readonly error: unknown;
  readonly onRetry: () => void;
}

export function IncidentDetailError({
  error,
  onRetry,
}: IncidentDetailErrorProps) {
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <div className="space-y-4">
      <BackToIncidentsLink />
      <ErrorState
        title={notFound ? 'Incident not found' : "Couldn't load incident"}
        message={
          notFound
            ? 'This incident does not exist or you no longer have access to it.'
            : error instanceof Error
              ? error.message
              : 'Unable to load this incident. Please try again.'
        }
        onRetry={onRetry}
      />
    </div>
  );
}
