import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AdminPaginationProps {
  readonly skip: number;
  readonly pageSize: number;
  readonly total: number;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export function AdminPagination({
  skip,
  pageSize,
  total,
  onPrevious,
  onNext,
}: AdminPaginationProps) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] text-zinc-400">
      <span>
        Showing {skip + 1}–{Math.min(skip + pageSize, total)} of {total}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={skip === 0}
          className="btn-secondary focus-ring inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft aria-hidden="true" size={13} />
          Previous
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={skip + pageSize >= total}
          className="btn-secondary focus-ring inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight aria-hidden="true" size={13} />
        </button>
      </div>
    </div>
  );
}
