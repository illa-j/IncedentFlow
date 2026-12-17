import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { Logo } from '@/shared/components/layout/Logo';

interface PublicStatusPageHeaderProps {
  readonly showRefresh: boolean;
  readonly isFetching: boolean;
  readonly onRefresh: () => void;
}

export function PublicStatusPageHeader({
  showRefresh,
  isFetching,
  onRefresh,
}: PublicStatusPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Link
        href="/"
        className="focus-ring inline-flex items-center gap-2.5 rounded-md text-zinc-50"
      >
        <Logo className="flex items-center gap-2.5" />
        <span className="sr-only"> — home</span>
      </Link>
      {showRefresh ? (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="btn-secondary focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-[12px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            size={13}
            strokeWidth={2}
            className={isFetching ? 'animate-spin' : undefined}
          />
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </button>
      ) : null}
    </header>
  );
}
