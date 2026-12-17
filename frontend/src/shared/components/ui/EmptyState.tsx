import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

interface EmptyStateProps {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cx(
        'flex flex-col items-center rounded-2xl border border-dashed border-zinc-800 bg-[#111114] px-6 py-12 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-xl border border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300"
      >
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <h3 className="mt-4 text-[16px] font-medium tracking-[-0.01em] text-zinc-100">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-[13px] leading-6 text-zinc-400">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
