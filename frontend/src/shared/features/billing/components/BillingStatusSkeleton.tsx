import { Skeleton } from '@/shared/components/ui/Skeleton';

export function BillingStatusSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading billing status…</span>
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
