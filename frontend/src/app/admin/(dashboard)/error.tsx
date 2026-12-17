'use client';

import { ErrorState } from '@/shared/components/ui/ErrorState';

export default function AdminError({
  reset,
}: {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}) {
  return (
    <ErrorState
      title="Admin page failed to load"
      message="Something went wrong while loading this page. Try again or pick another section from the admin navigation."
      onRetry={reset}
    />
  );
}
