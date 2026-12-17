import type { Metadata } from 'next';
import { BillingPageView } from './_components/BillingPageView';

export const metadata: Metadata = {
  title: 'Billing — IncidentFlow Console',
  description: 'Manage your IncidentFlow plan and upgrade with Telegram Stars.',
};

export default function BillingPage() {
  return <BillingPageView />;
}
