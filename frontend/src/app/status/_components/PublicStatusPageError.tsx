import Link from 'next/link';
import { ErrorState } from '@/shared/components/ui/ErrorState';

interface PublicStatusPageErrorProps {
  readonly notFound: boolean;
  readonly error: unknown;
  readonly onRetry?: () => void;
}

export function PublicStatusPageError({
  notFound,
  error,
  onRetry,
}: PublicStatusPageErrorProps) {
  return (
    <div className="space-y-4">
      <ErrorState
        title={notFound ? 'Status page not found' : "Couldn't load status page"}
        message={
          notFound
            ? 'This status page does not exist or is no longer public.'
            : error instanceof Error
              ? error.message
              : 'Unable to load this status page. Please try again.'
        }
        onRetry={onRetry}
      />
      <div className="text-center">
        <Link
          href="/"
          className="focus-ring rounded-sm text-[12.5px] font-medium text-indigo-300 hover:text-indigo-200"
        >
          Back to IncidentFlow
        </Link>
      </div>
    </div>
  );
}
