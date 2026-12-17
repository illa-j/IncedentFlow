'use client';

import Link from 'next/link';
import { Logo } from '@/shared/components/layout/Logo';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminLoginForm } from './AdminLoginForm';

export function AdminLoginView() {
  useDocumentTitle('Admin sign in — IncidentFlow');

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-canvas px-5 py-12 text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-18rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14),transparent_66%)] blur-3xl" />
        <div className="bg-noise absolute inset-0 opacity-[0.022] mix-blend-soft-light" />
      </div>

      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="focus-ring mx-auto mb-8 flex w-fit items-center gap-2.5 rounded-md text-zinc-50"
        >
          <Logo className="flex items-center gap-2.5" />
        </Link>

        <AdminLoginForm />

        <p className="mt-5 text-center font-mono text-[10px] text-zinc-400">
          <Link href="/" className="focus-ring rounded-sm hover:text-zinc-300">
            ← Back to IncidentFlow
          </Link>
        </p>
      </div>
    </main>
  );
}
