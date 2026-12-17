import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

interface SectionHeadingProps {
  readonly id: string;
  readonly index: string;
  readonly eyebrow: string;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly align?: 'left' | 'center';
  readonly className?: string;
}

export function SectionHeading({
  id,
  index,
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: SectionHeadingProps) {
  const centered = align === 'center';

  return (
    <div
      className={cx(
        centered ? 'mx-auto max-w-3xl text-center' : 'max-w-[40rem]',
        className,
      )}
    >
      <p
        className={cx(
          'flex items-center gap-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-zinc-400',
          centered && 'justify-center',
        )}
      >
        <span className="text-zinc-400">{index}</span>
        <span aria-hidden="true" className="h-px w-5 bg-zinc-700" />
        {eyebrow}
      </p>

      <h2
        id={id}
        className="mt-5 text-balance text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.07] tracking-[-0.04em] text-zinc-50"
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cx(
            'mt-5 text-pretty text-[15px] leading-[1.75] text-zinc-400 sm:text-[15.5px]',
            centered && 'mx-auto max-w-[36rem]',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
