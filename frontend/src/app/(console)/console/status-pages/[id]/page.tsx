import type { Metadata } from 'next';
import { StatusPageDetailView } from '../_components/StatusPageDetailView';

export const metadata: Metadata = {
  title: 'Status page — IncidentFlow Console',
  description:
    'Manage a status page, attach monitors and control its public visibility.',
};

interface StatusPageDetailPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function StatusPageDetailPage({
  params,
}: StatusPageDetailPageProps) {
  const { id } = await params;
  return <StatusPageDetailView pageId={id} />;
}
