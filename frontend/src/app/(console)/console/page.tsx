import type { Metadata } from 'next';
import { MonitorsPageView } from './_components/MonitorsPageView';

export const metadata: Metadata = {
  title: 'Monitors — IncidentFlow Console',
  description:
    'Manage your IncidentFlow HTTP monitors, uptime, latency and check history.',
};

export default function ConsolePage() {
  return <MonitorsPageView />;
}
