'use client';

import { RefreshCw } from 'lucide-react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminSystem } from '@/shared/features/admin/hooks';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPageHeader } from '../../_components/AdminPageHeader';
import { AdminSystemCard } from './overview/AdminSystemCard';

export function AdminSystemView() {
  useDocumentTitle('Admin system — IncidentFlow');
  const query = useAdminSystem();

  return (
    <div>
      <AdminPageHeader
        title="System"
        description="Liveness of the database, Redis and Telegram long-polling worker."
        actions={
          <button
            type="button"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:opacity-60"
          >
            <RefreshCw
              aria-hidden="true"
              size={14}
              strokeWidth={2}
              className={query.isFetching ? 'animate-spin' : undefined}
            />
            Refresh
          </button>
        }
      />
      <div className="mt-8 max-w-4xl">
        {query.isPending ? (
          <div role="status" aria-live="polite" className="space-y-4">
            <span className="sr-only">Loading system status…</span>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : query.isError || !query.data ? (
          <ErrorState
            title="Couldn't load system status"
            message={
              query.error instanceof Error
                ? query.error.message
                : 'Unable to load system diagnostics.'
            }
            onRetry={() => void query.refetch()}
          />
        ) : (
          <AdminSystemCard system={query.data} />
        )}
      </div>
    </div>
  );
}
