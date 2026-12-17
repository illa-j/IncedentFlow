'use client';

import { useState } from 'react';
import { StatusPageFormSheet } from '@/shared/features/status-pages/components/StatusPageFormSheet';
import { useStatusPages } from '@/shared/features/status-pages/hooks';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { StatusPagesHeader } from './status-pages-page/StatusPagesHeader';
import { StatusPagesListSection } from './status-pages-page/StatusPagesListSection';

export function StatusPagesPageView() {
  useDocumentTitle('Status pages — IncidentFlow');
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const query = useStatusPages();
  const pages = query.data ?? [];

  const openCreate = () => {
    setNotice(null);
    setCreateOpen(true);
  };

  return (
    <div>
      <StatusPagesHeader onCreate={openCreate} />

      {notice ? (
        <p
          role="status"
          className="mt-5 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-4 py-3 text-[12.5px] leading-5 text-emerald-200"
        >
          {notice}
        </p>
      ) : null}

      <StatusPagesListSection
        pages={pages}
        isPending={query.isPending}
        isError={query.isError}
        isFetching={query.isFetching}
        error={query.error}
        onRetry={() => void query.refetch()}
        onCreate={openCreate}
      />

      <StatusPageFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={(page) => {
          setNotice(`Status page "${page.title}" created.`);
        }}
      />
    </div>
  );
}
