import { ErrorState } from '@/shared/components/ui/ErrorState';
import { AdminBackToUsersLink } from '../AdminBackToUsersLink';

interface AdminUserDetailErrorProps {
  readonly message: string;
  readonly onRetry: () => void;
}

export function AdminUserDetailError({
  message,
  onRetry,
}: AdminUserDetailErrorProps) {
  return (
    <div className="space-y-4">
      <AdminBackToUsersLink />
      <ErrorState title="User not found" message={message} onRetry={onRetry} />
    </div>
  );
}
