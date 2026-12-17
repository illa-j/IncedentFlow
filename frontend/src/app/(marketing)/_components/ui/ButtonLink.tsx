import Link from 'next/link';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

type ButtonVariant = 'primary' | 'secondary';
type ButtonSize = 'sm' | 'lg';

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  readonly href: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly prefetch?: boolean;
  readonly children: ReactNode;
}

const BASE_CLASSES =
  'group inline-flex items-center justify-center gap-2 rounded-[10px] font-medium tracking-[-0.01em] focus-ring';

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  lg: 'h-12 px-5 text-[14px]',
};

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'sm',
  prefetch,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = cx(
    BASE_CLASSES,
    SIZE_CLASSES[size],
    variant === 'primary' ? 'btn-primary' : 'btn-secondary',
    className,
  );

  // Internal routes get client-side navigation; hashes and external URLs stay
  // native anchors so in-page scrolling and downloads keep their behaviour.
  if (href.startsWith('/')) {
    return (
      <Link href={href} prefetch={prefetch} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={classes} {...rest}>
      {children}
    </a>
  );
}
