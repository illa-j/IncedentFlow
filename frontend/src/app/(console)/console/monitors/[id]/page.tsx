import type { Metadata } from 'next';
import { MonitorDetailView } from '../../_components/MonitorDetailView';

export const metadata: Metadata = {
  title: 'Monitor — IncidentFlow Console',
  description:
    'Inspect monitor status, uptime, latency, raw checks and recent incidents.',
};

interface MonitorDetailPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function MonitorDetailPage({
  params,
}: MonitorDetailPageProps) {
  const { id } = await params;
  return <MonitorDetailView monitorId={id} />;
}
