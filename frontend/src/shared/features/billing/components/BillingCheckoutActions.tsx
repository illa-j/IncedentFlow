import { ExternalLink, RefreshCw } from 'lucide-react';

interface BillingCheckoutActionsProps {
  readonly invoiceUrl: string;
  readonly isFetching: boolean;
  readonly onRefresh: () => void;
  readonly onCancel: () => void;
}

export function BillingCheckoutActions({
  invoiceUrl,
  isFetching,
  onRefresh,
  onCancel,
}: BillingCheckoutActionsProps) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <a
        href={invoiceUrl}
        target="_blank"
        rel="noreferrer"
        className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/[0.12] px-3 py-2 text-[12px] font-medium text-indigo-100 hover:bg-indigo-500/[0.2]"
      >
        <ExternalLink aria-hidden="true" size={13} strokeWidth={2} />
        Open Telegram invoice
      </a>
      <button
        type="button"
        onClick={onRefresh}
        disabled={isFetching}
        className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-[12px] font-medium text-indigo-200 hover:text-white disabled:opacity-60"
      >
        <RefreshCw
          aria-hidden="true"
          size={12}
          strokeWidth={2}
          className={isFetching ? 'animate-spin' : undefined}
        />
        Refresh status
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="focus-ring rounded-sm text-[12px] font-medium text-zinc-400 hover:text-zinc-100"
      >
        Cancel waiting
      </button>
    </div>
  );
}
