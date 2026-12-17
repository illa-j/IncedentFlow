import type { Metadata } from 'next';
import { AdminLoginView } from './_components/AdminLoginView';

export const metadata: Metadata = {
  title: 'Admin sign in — IncidentFlow',
  description: 'Sign in to the IncidentFlow administration panel.',
};

export default function AdminLoginPage() {
  return <AdminLoginView />;
}
