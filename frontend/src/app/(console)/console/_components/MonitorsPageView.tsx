'use client';

import { MonitorToolbar } from '@/shared/features/monitors/components/MonitorToolbar';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { MonitorsHeader } from './monitors-page/MonitorsHeader';
import { MonitorsListSection } from './monitors-page/MonitorsListSection';
import { MonitorsSummary } from './monitors-page/MonitorsSummary';

export function MonitorsPageView() {
  useDocumentTitle('Monitors — IncidentFlow');

  return (
    <div>
      <MonitorsHeader />
      <MonitorsSummary />
      <div className="mt-6">
        <MonitorToolbar />
      </div>
      <MonitorsListSection />
    </div>
  );
}
