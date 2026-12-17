'use client';

import { useState } from 'react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { AdminMonitorsResults } from './AdminMonitorsResults';
import { AdminSimpleSearch } from './AdminSimpleSearch';

export function AdminMonitorsView() {
  useDocumentTitle('Admin monitors — IncidentFlow');

  return (
    <div>
      <AdminPageHeader
        title="Monitors"
        description="Read-only view of all monitors across IncidentFlow accounts."
      />
      <AdminMonitorsSearch />
    </div>
  );
}

function AdminMonitorsSearch() {
  const [search, setSearch] = useState('');

  return (
    <>
      <div className="mt-6">
        <AdminSimpleSearch
          id="admin-monitor-search"
          label="Search monitors"
          placeholder="Monitor name, URL or owner…"
          onSearch={setSearch}
        />
      </div>
      <div className="mt-4">
        <AdminMonitorsResults search={search} />
      </div>
    </>
  );
}
