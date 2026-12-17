import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Admin — IncidentFlow',
  description: 'IncidentFlow administration panel.',
};

export default function AdminRootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return children;
}
