import { ErrorState } from '@/shared/components/ui/ErrorState';
import { ApiError } from '@/shared/lib/api-client';
import { BackToStatusPagesLink } from './BackToStatusPagesLink';

interface StatusPageDetailErrorProps {
  readonly error: unknown;
  readonly onRetry: () => void;
}

export function StatusPageDetailError({
  error,
  onRetry,
}: StatusPageDetailErrorProps) {
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <div className="space-y-4">
      <BackToStatusPagesLink />
      <ErrorState
        title={notFound ? 'Status page not found' : "Couldn't load status page"}
        message={
          notFound
            ? 'This status page does not exist or you no longer have access to it.'
            : error instanceof Error
              ? error.message
              : 'Unable to load this status page. Please try again.'
        }
        onRetry={onRetry}
      />
    </div>
  );
}
