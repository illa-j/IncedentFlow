'use client';

import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminPageHeader } from '../../_components/AdminPageHeader';
import { AdminOverviewKpis } from './overview/AdminOverviewKpis';
import { AdminOverviewRecentAudit } from './overview/AdminOverviewRecentAudit';
import { AdminOverviewRecentPayments } from './overview/AdminOverviewRecentPayments';
import { AdminOverviewRefreshButton } from './overview/AdminOverviewRefreshButton';
import { AdminOverviewSystem } from './overview/AdminOverviewSystem';

export function AdminOverviewView() {
  useDocumentTitle('Admin overview — IncidentFlow');

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="Key account, monitoring and Telegram Stars payment metrics."
        actions={<AdminOverviewRefreshButton />}
      />

      <div className="mt-8 space-y-6">
        <AdminOverviewKpis />
        <AdminOverviewSystem />
        <div className="grid gap-5 lg:grid-cols-2">
          <AdminOverviewRecentPayments />
          <AdminOverviewRecentAudit />
        </div>
      </div>
    </div>
  );
}
