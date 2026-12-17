import type { Metadata } from 'next';
import { SettingsPageView } from './_components/SettingsPageView';

export const metadata: Metadata = {
  title: 'Settings — IncidentFlow Console',
  description:
    'Manage your IncidentFlow account integrations, including Telegram incident alerts.',
};

export default function SettingsPage() {
  return <SettingsPageView />;
}
