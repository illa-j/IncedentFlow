import { cx } from '@/shared/lib/cx';

interface AdminNoticeProps {
  readonly tone: 'success' | 'danger';
  readonly message: string;
  readonly className?: string;
}

export function AdminNotice({ tone, message, className }: AdminNoticeProps) {
  return (
    <p
      role={tone === 'success' ? 'status' : 'alert'}
      className={cx(
        'rounded-xl border px-4 py-3 text-[12.5px]',
        tone === 'success'
          ? 'border-emerald-400/25 bg-emerald-400/[0.06] text-emerald-200'
          : 'border-rose-500/25 bg-rose-500/[0.06] text-rose-200',
        className,
      )}
    >
      {message}
    </p>
  );
}
