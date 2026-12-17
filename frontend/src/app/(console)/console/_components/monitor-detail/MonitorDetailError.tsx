import { ErrorState } from '@/shared/components/ui/ErrorState';
import { ApiError } from '@/shared/lib/api-client';
import { BackToMonitorsLink } from './BackToMonitorsLink';

interface MonitorDetailErrorProps {
  readonly error: unknown;
  readonly onRetry: () => void;
}

export function MonitorDetailError({
  error,
  onRetry,
}: MonitorDetailErrorProps) {
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <div className="space-y-4">
      <BackToMonitorsLink />
      <ErrorState
        title={notFound ? 'Monitor not found' : "Couldn't load monitor"}
        message={
          notFound
            ? 'This monitor does not exist or you no longer have access to it.'
            : error instanceof Error
              ? error.message
              : 'Unable to load this monitor. Please try again.'
        }
        onRetry={onRetry}
      />
    </div>
  );
}
