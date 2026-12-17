import { useEffect, useRef, useState, type RefObject } from 'react';

interface UseInViewOptions {
  readonly rootMargin?: string;
  readonly threshold?: number;
}

interface UseInViewResult<T extends Element> {
  readonly ref: RefObject<T | null>;
  readonly inView: boolean;
}

/**
 * One-shot intersection observer used to defer the WebGL scene until the
 * visual is actually near the viewport.
 */
export function useInView<T extends Element>({
  rootMargin = '240px 0px',
  threshold = 0.01,
}: UseInViewOptions = {}): UseInViewResult<T> {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      const timeoutId = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(timeoutId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [rootMargin, threshold]);

  return { ref, inView };
}
