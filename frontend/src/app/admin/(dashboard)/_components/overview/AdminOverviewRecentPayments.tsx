'use client';

import { useAdminPayments } from '@/shared/features/admin/hooks';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { AdminRecentPayments } from './AdminRecentPayments';

const EMPTY_PAYMENTS: readonly AdminPayment[] = [];

export function AdminOverviewRecentPayments() {
  const paymentsQuery = useAdminPayments({ limit: 5 });

  return (
    <AdminRecentPayments
      payments={paymentsQuery.data?.items ?? EMPTY_PAYMENTS}
    />
  );
}
