'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { NavigationPathTracker } from '@/shared/components/NavigationPathTracker';
import { CreateMonitorSheet } from '@/shared/features/monitors/components/CreateMonitorSheet';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';
import type { UserProfile } from '@/shared/features/auth/schemas';
import { ConsoleAccountBlock } from './console-shell/ConsoleAccountBlock';
import { ConsoleMobileDrawer } from './console-shell/ConsoleMobileDrawer';
import { ConsoleMobileHeader } from './console-shell/ConsoleMobileHeader';
import { ConsoleNav } from './console-shell/ConsoleNav';

interface ConsoleShellProps {
  readonly user: UserProfile;
}

function sameChromeUser(a: UserProfile, b: UserProfile): boolean {
  return (
    a.id === b.id &&
    a.first_name === b.first_name &&
    a.last_name === b.last_name &&
    a.username === b.username &&
    a.google_email === b.google_email
  );
}

export const ConsoleShell = memo(
  function ConsoleShell({ user }: ConsoleShellProps) {
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
      void useWorkspaceStore.persist.rehydrate();
    }, []);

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
          <ConsoleNav />
          <div className="mt-auto">
            <ConsoleAccountBlock user={user} />
          </div>
        </aside>

        <ConsoleMobileHeader mobileOpen={mobileOpen} onOpen={openMobile} />

        {mobileOpen ? (
          <ConsoleMobileDrawer user={user} onClose={closeMobile} />
        ) : null}

        <CreateMonitorSheet />
      </>
    );
  },
  (previous, next) => sameChromeUser(previous.user, next.user),
);
