'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { Logo } from '@/shared/components/layout/Logo';
import { NavigationPathTracker } from '@/shared/components/NavigationPathTracker';
import type { Admin } from '@/shared/features/admin/schemas';
import { AdminAccountBlock } from './AdminAccountBlock';
import { AdminMobileDrawer } from './AdminMobileDrawer';
import { AdminMobileHeader } from './AdminMobileHeader';
import { AdminNav } from './AdminNav';

interface AdminShellProps {
  readonly admin: Admin;
}

function sameAdmin(previous: Admin, next: Admin): boolean {
  return (
    previous.id === next.id &&
    previous.username === next.username &&
    previous.is_owner === next.is_owner
  );
}

export const AdminShell = memo(
  function AdminShell({ admin }: AdminShellProps) {
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
      if (!mobileOpen) return;
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') setMobileOpen(false);
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [mobileOpen]);

    const openMobile = useCallback(() => setMobileOpen(true), []);
    const closeMobile = useCallback(() => setMobileOpen(false), []);

    return (
      <>
        <NavigationPathTracker />
        <aside className="hidden border-r border-zinc-800/80 bg-[#0c0c0f] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div className="px-4 pt-5">
              <Logo className="flex items-center gap-2.5" />
              <p className="mt-3 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-indigo-300">
                Admin panel
              </p>
            </div>
            <AdminNav isOwner={admin.is_owner} />
          </div>
          <AdminAccountBlock admin={admin} />
        </aside>

        <AdminMobileHeader mobileOpen={mobileOpen} onOpen={openMobile} />

        {mobileOpen ? (
          <AdminMobileDrawer admin={admin} onClose={closeMobile} />
        ) : null}
      </>
    );
  },
  (previous, next) => sameAdmin(previous.admin, next.admin),
);
