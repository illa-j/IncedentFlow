import { Skeleton } from '@/shared/components/ui/Skeleton';

export function PublicStatusPageLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading status page…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-12 w-96 max-w-full" />
      <Skeleton className="h-5 w-80 max-w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
