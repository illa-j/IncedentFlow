import { ErrorState } from '@/shared/components/ui/ErrorState';
import { ApiError } from '@/shared/lib/api-client';
import { AdminBackToUsersLink } from '../AdminBackToUsersLink';

interface AdminUserDetailErrorProps {
  readonly error: unknown;
  readonly onRetry: () => void;
}

export function AdminUserDetailError({
  error,
  onRetry,
}: AdminUserDetailErrorProps) {
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <div className="space-y-4">
      <AdminBackToUsersLink />
      <h1 className="mt-3 text-[clamp(1.8rem,3vw,2.3rem)] font-semibold tracking-[-0.04em] text-zinc-50">
        {notFound ? 'User not found' : 'User details'}
      </h1>
      <ErrorState
        title={notFound ? 'Unable to load user' : "Couldn't load user"}
        message={
          notFound
            ? 'This user does not exist or may have been deleted.'
            : error instanceof Error
              ? error.message
              : 'Unable to load this user.'
        }
        onRetry={onRetry}
      />
    </div>
  );
}
