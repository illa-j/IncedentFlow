'use client';

import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useAdminUserPayments } from '@/shared/features/admin/hooks';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { AdminUserPaymentsCard } from '../AdminUserPaymentsCard';

const EMPTY_PAYMENTS: readonly AdminPayment[] = [];

export function AdminUserPaymentsSection({
  userId,
}: {
  readonly userId: string;
}) {
  const paymentsQuery = useAdminUserPayments(userId);

  if (paymentsQuery.isPending) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (paymentsQuery.isError) {
    return (
      <ErrorState
        title="Couldn't load payments"
        message="Unable to load this user's payments."
        onRetry={() => void paymentsQuery.refetch()}
      />
    );
  }

  return (
    <AdminUserPaymentsCard
      payments={paymentsQuery.data?.items ?? EMPTY_PAYMENTS}
    />
  );
}
