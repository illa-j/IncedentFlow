'use client';

import { ErrorState } from '@/shared/components/ui/ErrorState';

export default function ConsoleError({
  reset,
}: {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}) {
  return (
    <ErrorState
      title="Console failed to load"
      message="Something went wrong while loading this page. Try again or return to the monitors list."
      onRetry={reset}
    />
  );
}
