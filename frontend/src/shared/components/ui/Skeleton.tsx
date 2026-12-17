import { cx } from '@/shared/lib/cx';

export function Skeleton({ className }: { readonly className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'motion-reduce:animate-none animate-pulse rounded-lg bg-zinc-900',
        className,
      )}
    />
  );
}
