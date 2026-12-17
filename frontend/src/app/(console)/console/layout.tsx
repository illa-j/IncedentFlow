import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { userProfileSchema } from '@/shared/features/auth/schemas';
import {
  getInternalApiUrl,
  SESSION_COOKIE_NAME,
} from '@/shared/lib/server-api';
import { ConsoleShell } from './_components/ConsoleShell';

export const dynamic = 'force-dynamic';

export default async function ConsoleLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!accessToken) {
    redirect('/login');
  }

  const response = await fetch(`${getInternalApiUrl()}/users/me/`, {
    headers: { cookie: `${SESSION_COOKIE_NAME}=${accessToken}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    redirect('/login');
  }

  const parsed = userProfileSchema.safeParse(await response.json());
  if (!parsed.success) {
    redirect('/login');
  }

  return (
    <div className="min-h-svh bg-canvas text-zinc-100">
      <a href="#console-main" className="skip-link">
        Skip to content
      </a>
      <ConsoleShell user={parsed.data} />
      <div className="lg:pl-64">
        <main id="console-main" tabIndex={-1} className="focus:outline-none">
          <div className="mx-auto w-full max-w-[1320px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
