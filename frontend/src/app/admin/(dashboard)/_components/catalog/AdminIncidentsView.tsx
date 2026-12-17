'use client';

import { useState } from 'react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { AdminIncidentsResults } from './AdminIncidentsResults';
import { AdminSimpleSearch } from './AdminSimpleSearch';

export function AdminIncidentsView() {
  useDocumentTitle('Admin incidents — IncidentFlow');

  return (
    <div>
      <AdminPageHeader
        title="Incidents"
        description="Read-only view of recent incidents across all accounts."
      />
      <AdminIncidentsSearch />
    </div>
  );
}

function AdminIncidentsSearch() {
  const [search, setSearch] = useState('');

  return (
    <>
      <div className="mt-6">
        <AdminSimpleSearch
          id="admin-incident-search"
          label="Search incidents"
          placeholder="Title, monitor or owner…"
          onSearch={setSearch}
        />
      </div>
      <div className="mt-4">
        <AdminIncidentsResults search={search} />
      </div>
    </>
  );
}
