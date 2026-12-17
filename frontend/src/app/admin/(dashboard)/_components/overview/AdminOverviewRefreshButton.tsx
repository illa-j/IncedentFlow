'use client';

import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { adminKeys } from '@/shared/features/admin/hooks';

export function AdminOverviewRefreshButton() {
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: adminKeys.all }) > 0;

  return (
    <button
      type="button"
      onClick={() =>
        void queryClient.refetchQueries({
          queryKey: adminKeys.all,
          type: 'active',
        })
      }
      disabled={fetching}
      className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
    >
      <RefreshCw
        aria-hidden="true"
        size={14}
        strokeWidth={2}
        className={fetching ? 'animate-spin' : undefined}
      />
      Refresh
    </button>
  );
}
