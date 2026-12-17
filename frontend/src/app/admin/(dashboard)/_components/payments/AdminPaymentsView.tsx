'use client';

import { memo, useCallback, useState } from 'react';
import { AdminNotice } from '../../../_components/AdminNotice';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { useAdminSession } from '@/shared/features/admin/context';
import type { AdminPayment } from '@/shared/features/admin/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPaymentDetailSheet } from './AdminPaymentDetailSheet';
import {
  AdminPaymentsFilters,
  type AdminPaymentsFilterValues,
} from './AdminPaymentsFilters';
import { AdminPaymentsResults } from './AdminPaymentsResults';
import { AdminRefundSheet } from './AdminRefundSheet';

const PAGE_SIZE = 20;
const INITIAL_FILTERS: AdminPaymentsFilterValues = {
  search: '',
  status: '',
  plan: '',
};

interface AdminPaymentsSearchResultsProps {
  readonly isOwner: boolean;
  readonly onView: (payment: AdminPayment) => void;
  readonly onRefund: (payment: AdminPayment) => void;
}

const AdminPaymentsSearchResults = memo(function AdminPaymentsSearchResults({
  isOwner,
  onView,
  onRefund,
}: AdminPaymentsSearchResultsProps) {
  const [filters, setFilters] =
    useState<AdminPaymentsFilterValues>(INITIAL_FILTERS);
  const [skip, setSkip] = useState(0);

  const handleApply = useCallback((next: AdminPaymentsFilterValues) => {
    setFilters(next);
    setSkip(0);
  }, []);

  const previousPage = useCallback(() => {
    setSkip((current) => Math.max(0, current - PAGE_SIZE));
  }, []);

  const nextPage = useCallback(() => {
    setSkip((current) => current + PAGE_SIZE);
  }, []);

  return (
    <>
      <div className="mt-6">
        <AdminPaymentsFilters onApply={handleApply} />
      </div>
      <div className="mt-4">
        <AdminPaymentsResults
          filters={filters}
          skip={skip}
          pageSize={PAGE_SIZE}
          isOwner={isOwner}
          onView={onView}
          onRefund={onRefund}
          onPrevious={previousPage}
          onNext={nextPage}
        />
      </div>
    </>
  );
});

export function AdminPaymentsView() {
  useDocumentTitle('Admin payments — IncidentFlow');
  const admin = useAdminSession();
  const [selected, setSelected] = useState<AdminPayment | null>(null);
  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const closeDetailSheet = useCallback(() => {
    setSelected(null);
  }, []);

  const closeRefundSheet = useCallback(() => {
    setRefundTarget(null);
  }, []);

  const handleRefunded = useCallback((message: string) => {
    setNotice(message);
    setRefundTarget(null);
  }, []);

  const handleRefundOpen = useCallback((payment: AdminPayment) => {
    setRefundTarget(payment);
  }, []);

  return (
    <div>
      <AdminPageHeader
        title="Payments"
        description="Telegram Stars payments, invoices and refunds."
      />

      {notice ? (
        <AdminNotice tone="success" message={notice} className="mt-5" />
      ) : null}

      <AdminPaymentsSearchResults
        isOwner={admin.is_owner}
        onView={setSelected}
        onRefund={handleRefundOpen}
      />

      {selected ? (
        <AdminPaymentDetailSheet
          payment={selected}
          onClose={closeDetailSheet}
        />
      ) : null}

      {refundTarget ? (
        <AdminRefundSheet
          payment={refundTarget}
          onClose={closeRefundSheet}
          onRefunded={handleRefunded}
        />
      ) : null}
    </div>
  );
}
