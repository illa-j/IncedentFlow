import type { Metadata } from 'next';
import { StatusPagesPageView } from './_components/StatusPagesPageView';

export const metadata: Metadata = {
  title: 'Status pages — IncidentFlow Console',
  description:
    'Create and manage public or private status pages for your monitored services.',
};

export default function StatusPagesPage() {
  return <StatusPagesPageView />;
}
