import { Skeleton } from '@/shared/components/ui/Skeleton';

export function IncidentDetailLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading incident…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="h-20 w-full" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}
