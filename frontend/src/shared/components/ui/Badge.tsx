import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-zinc-700/80 bg-zinc-900/60 text-zinc-300',
  success: 'border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300',
  warning: 'border-amber-400/25 bg-amber-400/[0.08] text-amber-300',
  danger: 'border-rose-400/25 bg-rose-400/[0.08] text-rose-300',
  info: 'border-indigo-400/25 bg-indigo-400/[0.08] text-indigo-300',
};

interface BadgeProps {
  readonly tone?: BadgeTone;
  readonly children: ReactNode;
  readonly className?: string;
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em]',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
