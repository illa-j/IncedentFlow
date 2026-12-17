import { Skeleton } from '@/shared/components/ui/Skeleton';

export function AdminUserDetailLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading user…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
