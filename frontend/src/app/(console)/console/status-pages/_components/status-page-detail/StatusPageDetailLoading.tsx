import { Skeleton } from '@/shared/components/ui/Skeleton';

export function StatusPageDetailLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading status page…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="h-4 w-64" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-56 w-full" />
    </div>
  );
}
