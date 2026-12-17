import type { Metadata } from 'next';
import { AuthShell } from '@/shared/features/auth/components/AuthShell';
import { OAuthForm } from '@/shared/features/auth/components/OAuthForm';

export const metadata: Metadata = {
  title: 'Sign in — IncidentFlow',
  description:
    'Sign in to IncidentFlow with Google or Telegram to check your monitors, pick up incidents and update your Status Page.',
};

export default function LoginPage() {
  return (
    <AuthShell mode="signin">
      <OAuthForm mode="signin" />
    </AuthShell>
  );
}
