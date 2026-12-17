import type { Metadata } from 'next';
import { IncidentsPageView } from '../_components/IncidentsPageView';

export const metadata: Metadata = {
  title: 'Incidents — IncidentFlow Console',
  description: 'Review automatic and manual incidents across your monitors.',
};

export default function IncidentsPage() {
  return <IncidentsPageView />;
}
