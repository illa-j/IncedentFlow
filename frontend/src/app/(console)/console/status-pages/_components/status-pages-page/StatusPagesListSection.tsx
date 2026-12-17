import { Globe, Plus, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import type { StatusPage } from '@/shared/features/status-pages/schemas';
import { StatusPageCard } from './StatusPageCard';

interface StatusPagesListSectionProps {
  readonly pages: readonly StatusPage[];
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isFetching: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly onCreate: () => void;
}

export function StatusPagesListSection({
  pages,
  isPending,
  isError,
  isFetching,
  error,
  onRetry,
  onCreate,
}: StatusPagesListSectionProps) {
  return (
    <section
      aria-label="Status page list"
      aria-busy={isFetching || undefined}
      className="mt-6"
    >
      {isPending ? (
        <div className="space-y-3">
          <span className="sr-only">Loading status pages…</span>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Couldn't load status pages"
          message={
            error instanceof Error
              ? error.message
              : 'Unable to load status pages. Please try again.'
          }
          onRetry={onRetry}
        />
      ) : pages.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No status pages yet."
          description="Create a status page, attach the monitors your customers care about and share one link when incidents happen."
          action={
            <button
              type="button"
              onClick={onCreate}
              className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium"
            >
              <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
              Create status page
            </button>
          }
        />
      ) : (
        <>
          {isFetching ? (
            <p
              role="status"
              className="mb-2 flex items-center justify-end gap-1.5 font-mono text-[10.5px] text-zinc-400"
            >
              <RefreshCw
                aria-hidden="true"
                size={11}
                strokeWidth={2}
                className="animate-spin"
              />
              Updating…
            </p>
          ) : null}
          <ul className="space-y-3">
            {pages.map((page) => (
              <StatusPageCard key={page.id} page={page} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
