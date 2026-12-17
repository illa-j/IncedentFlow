'use client';

import { useState } from 'react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { AdminSimpleSearch } from './AdminSimpleSearch';
import { AdminStatusPagesResults } from './AdminStatusPagesResults';

export function AdminStatusPagesView() {
  useDocumentTitle('Admin status pages — IncidentFlow');

  return (
    <div>
      <AdminPageHeader
        title="Status pages"
        description="Read-only view of public and private status pages."
      />
      <AdminStatusPagesSearch />
    </div>
  );
}

function AdminStatusPagesSearch() {
  const [search, setSearch] = useState('');

  return (
    <>
      <div className="mt-6">
        <AdminSimpleSearch
          id="admin-status-page-search"
          label="Search status pages"
          placeholder="Title, slug or owner…"
          onSearch={setSearch}
        />
      </div>
      <div className="mt-4">
        <AdminStatusPagesResults search={search} />
      </div>
    </>
  );
}
