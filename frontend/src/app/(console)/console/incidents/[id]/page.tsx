import type { Metadata } from 'next';
import { IncidentDetailView } from '../../_components/IncidentDetailView';

export const metadata: Metadata = {
  title: 'Incident — IncidentFlow Console',
  description:
    'View an incident timeline and post status updates for your team.',
};

interface IncidentDetailPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function IncidentDetailPage({
  params,
}: IncidentDetailPageProps) {
  const { id } = await params;
  return <IncidentDetailView incidentId={id} />;
}
