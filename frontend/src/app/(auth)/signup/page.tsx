import type { Metadata } from 'next';
import { AuthShell } from '@/shared/features/auth/components/AuthShell';
import { OAuthForm } from '@/shared/features/auth/components/OAuthForm';

export const metadata: Metadata = {
  title: 'Start for free — IncidentFlow',
  description:
    'Create your IncidentFlow account with Google or Telegram and start monitoring your site or API with Telegram alerts and a public Status Page.',
};

export default function SignupPage() {
  return (
    <AuthShell mode="signup">
      <OAuthForm mode="signup" />
    </AuthShell>
  );
}
