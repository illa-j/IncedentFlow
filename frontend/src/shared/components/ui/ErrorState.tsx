import { CircleAlert, RefreshCw } from 'lucide-react';
import { cx } from '@/shared/lib/cx';

interface ErrorStateProps {
  readonly title?: string;
  readonly message: string;
  readonly onRetry?: () => void;
  readonly retryLabel?: string;
  readonly className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cx(
        'flex flex-col items-center rounded-2xl border border-rose-500/25 bg-rose-500/[0.05] px-6 py-10 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid h-10 w-10 place-items-center rounded-xl border border-rose-400/20 bg-rose-400/[0.08] text-rose-300"
      >
        <CircleAlert size={18} strokeWidth={1.8} />
      </span>
      <h3 className="mt-4 text-[15px] font-medium text-zinc-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-[13px] leading-6 text-zinc-400">
        {message}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="btn-secondary focus-ring mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium tracking-[-0.01em]"
        >
          <RefreshCw aria-hidden="true" size={14} strokeWidth={2} />
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}
