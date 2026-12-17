'use client';

import { useStatusPage } from '@/shared/features/status-pages/hooks';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { StatusPageDetailError } from './status-page-detail/StatusPageDetailError';
import { StatusPageDetailLoading } from './status-page-detail/StatusPageDetailLoading';
import { StatusPageMonitorsSection } from './status-page-detail/StatusPageMonitorsSection';
import { StatusPageOverview } from './status-page-detail/StatusPageOverview';

export function StatusPageDetailView({ pageId }: { readonly pageId: string }) {
  const pageQuery = useStatusPage(pageId);
  const page = pageQuery.data;

  useDocumentTitle(
    page ? `${page.title} — IncidentFlow` : 'Status page — IncidentFlow',
  );

  if (pageQuery.isPending) {
    return <StatusPageDetailLoading />;
  }

  if (pageQuery.isError || !page) {
    return (
      <StatusPageDetailError
        error={pageQuery.error}
        onRetry={() => void pageQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <StatusPageOverview page={page} />
      <StatusPageMonitorsSection
        pageId={page.id}
        monitorIds={page.monitor_ids}
      />
    </div>
  );
}
