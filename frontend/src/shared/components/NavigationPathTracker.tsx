'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { syncPathname } from '@/shared/lib/navigation-path-store';

/**
 * Keeps the external pathname store in sync with the Next.js router.
 *
 * It renders no DOM, so navigation updates only this invisible component and
 * the individual nav links whose active boolean actually changed.
 */
export function NavigationPathTracker() {
  const pathname = usePathname();

  useEffect(() => {
    syncPathname(pathname);
  }, [pathname]);

  return null;
}
