'use client';

let currentPathname =
  typeof window === 'undefined' ? '' : window.location.pathname;
const listeners = new Set<() => void>();

/**
 * Subscribe to pathname changes without causing React renders.
 * Navigation links update their own DOM attributes/classes imperatively.
 */
export function subscribePathname(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentPathname(): string {
  return currentPathname;
}

export function syncPathname(nextPathname: string): void {
  if (nextPathname === currentPathname) return;
  currentPathname = nextPathname;
  for (const listener of listeners) listener();
}
