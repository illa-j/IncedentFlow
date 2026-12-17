import { Skeleton } from '@/shared/components/ui/Skeleton';

interface AdminListSkeletonProps {
  readonly label: string;
  readonly variant?: 'table' | 'cards';
}

export function AdminListSkeleton({
  label,
  variant = 'table',
}: AdminListSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {variant === 'cards' ? (
        <>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </>
      ) : (
        <>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-64 w-full" />
        </>
      )}
    </div>
  );
}
