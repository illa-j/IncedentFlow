'use client';

import { memo, useCallback, useState } from 'react';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import {
  AdminAuditFilters,
  type AdminAuditFilterValues,
} from './AdminAuditFilters';
import { AdminAuditResults } from './AdminAuditResults';

const PAGE_SIZE = 50;
const INITIAL_FILTERS: AdminAuditFilterValues = {
  admin_username: '',
  action: '',
  target_type: '',
};

const AdminAuditSearchResults = memo(function AdminAuditSearchResults() {
  const [filters, setFilters] =
    useState<AdminAuditFilterValues>(INITIAL_FILTERS);
  const [skip, setSkip] = useState(0);

  const handleApply = useCallback((next: AdminAuditFilterValues) => {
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
        <AdminAuditFilters onApply={handleApply} />
      </div>
      <div className="mt-4">
        <AdminAuditResults
          filters={filters}
          skip={skip}
          pageSize={PAGE_SIZE}
          onPrevious={previousPage}
          onNext={nextPage}
        />
      </div>
    </>
  );
});

export function AdminAuditView() {
  useDocumentTitle('Admin audit log — IncidentFlow');

  return (
    <div>
      <AdminPageHeader
        title="Audit log"
        description="Every mutating action performed by administrators."
      />
      <AdminAuditSearchResults />
    </div>
  );
}
