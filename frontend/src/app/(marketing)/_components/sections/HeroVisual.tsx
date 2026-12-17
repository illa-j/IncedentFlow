'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import { useInView } from '../hooks/useInView';
import { useMediaQuery, usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { cx } from '@/shared/lib/cx';
import { GlobeSkeleton } from '../three/GlobeSkeleton';
import { GlobeFallback } from '../three/GlobeFallback';
import { SceneErrorBoundary } from '../three/SceneErrorBoundary';

const HologramScene = lazy(() => import('../three/HologramScene'));

interface NetworkInformationLike {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
  readonly addEventListener?: (type: 'change', listener: () => void) => void;
  readonly removeEventListener?: (type: 'change', listener: () => void) => void;
}

function hasConstrainedNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const connection = (
    navigator as Navigator & { readonly connection?: NetworkInformationLike }
  ).connection;
  if (!connection) return false;
  return (
    Boolean(connection.saveData) ||
    connection.effectiveType === 'slow-2g' ||
    connection.effectiveType === '2g'
  );
}

/**
 * Bare globe stage: no overlays, badges, halos, frames or decorative chrome.
 * The transparent canvas sits on the page background and is draggable once
 * the lazy procedural 3D chunk has loaded. Touch devices, reduced-motion
 * users and constrained networks get the lightweight static globe instead of
 * downloading the Three.js chunk.
 */
export function HeroVisual() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useMediaQuery('(pointer: fine)');
  const [constrainedNetwork, setConstrainedNetwork] = useState(false);

  useEffect(() => {
    const connection = (
      navigator as Navigator & { readonly connection?: NetworkInformationLike }
    ).connection;
    if (!connection) return;
    const update = () => setConstrainedNetwork(hasConstrainedNetwork());
    update();
    connection.addEventListener?.('change', update);
    return () => connection.removeEventListener?.('change', update);
  }, []);

  const canRenderScene =
    inView && finePointer && !reducedMotion && !constrainedNetwork;

  return (
    <div className="relative mx-auto h-[24rem] w-full max-w-[700px] sm:h-[30rem] lg:h-[clamp(30rem,44vw,39rem)]">
      <div
        ref={ref}
        aria-hidden="true"
        className={cx(
          'absolute inset-0',
          !finePointer && 'pointer-events-none',
        )}
      >
        {canRenderScene ? (
          <SceneErrorBoundary fallback={<GlobeFallback />}>
            <Suspense fallback={<GlobeSkeleton />}>
              <HologramScene reducedMotion={reducedMotion} />
            </Suspense>
          </SceneErrorBoundary>
        ) : inView ? (
          <GlobeFallback />
        ) : (
          <GlobeSkeleton />
        )}
      </div>
    </div>
  );
}
