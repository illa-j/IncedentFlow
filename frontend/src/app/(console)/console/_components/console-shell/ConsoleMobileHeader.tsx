'use client';

import { memo } from 'react';
import Link from 'next/link';
import { Menu, Plus } from 'lucide-react';
import { Logo } from '@/shared/components/layout/Logo';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';

interface ConsoleMobileHeaderProps {
  readonly mobileOpen: boolean;
  readonly onOpen: () => void;
}

export const ConsoleMobileHeader = memo(function ConsoleMobileHeader({
  mobileOpen,
  onOpen,
}: ConsoleMobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-zinc-900/70 bg-canvas/85 px-4 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
        className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-zinc-800 bg-[#0b0b0e] text-zinc-300"
      >
        <Menu aria-hidden="true" size={17} strokeWidth={1.9} />
      </button>
      <Link href="/" className="focus-ring rounded-md text-zinc-50">
        <Logo className="flex items-center gap-2" />
      </Link>
      <button
        type="button"
        onClick={() => useWorkspaceStore.getState().openCreateMonitor()}
        aria-label="Add monitor"
        className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-indigo-400/25 bg-indigo-500/[0.12] text-indigo-200"
      >
        <Plus aria-hidden="true" size={17} strokeWidth={2.1} />
      </button>
    </header>
  );
});
