'use client';

import type { ReactNode } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useInView } from '../hooks/useInView';
import { cx } from '@/shared/lib/cx';

interface RevealProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly delay?: number;
}

/**
 * Quiet scroll-reveal wrapper. Content is always in the DOM and becomes fully
 * visible as soon as it enters the viewport; reduced-motion users skip the
 * transition entirely.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const reducedMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>({
    rootMargin: '0px 0px -8% 0px',
    threshold: 0.08,
  });

  const visible = inView || reducedMotion;

  return (
    <div
      ref={ref}
      className={cx(
        'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
        className,
      )}
      style={
        visible && !reducedMotion && delay > 0
          ? { transitionDelay: `${delay}ms` }
          : undefined
      }
    >
      {children}
    </div>
  );
}
