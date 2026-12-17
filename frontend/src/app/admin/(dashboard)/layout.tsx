import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminSchema } from '@/shared/features/admin/schemas';
import { AdminSessionProvider } from '@/shared/features/admin/context';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getInternalApiUrl,
} from '@/shared/lib/server-api';
import { AdminShell } from '../_components/admin-shell/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!accessToken) {
    redirect('/admin/login');
  }

  const response = await fetch(`${getInternalApiUrl()}/admin/me`, {
    headers: {
      cookie: `${ADMIN_SESSION_COOKIE_NAME}=${accessToken}`,
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    redirect('/admin/login');
  }

  const parsed = adminSchema.safeParse(await response.json());
  if (!parsed.success) {
    redirect('/admin/login');
  }

  const sessionAdmin = {
    id: parsed.data.id,
    username: parsed.data.username,
    is_owner: parsed.data.is_owner,
  };

  return (
    <div className="min-h-svh bg-canvas text-zinc-100">
      <a href="#admin-main" className="skip-link">
        Skip to content
      </a>
      <AdminShell admin={sessionAdmin} />
      <div className="lg:pl-64">
        <main id="admin-main" tabIndex={-1} className="focus:outline-none">
          <div className="mx-auto w-full max-w-[1320px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            <AdminSessionProvider admin={sessionAdmin}>
              {children}
            </AdminSessionProvider>
          </div>
        </main>
      </div>
    </div>
  );
}
