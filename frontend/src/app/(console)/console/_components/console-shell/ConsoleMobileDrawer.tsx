'use client';

import { memo } from 'react';
import { X } from 'lucide-react';
import type { UserProfile } from '@/shared/features/auth/schemas';
import { ConsoleAccountBlock } from './ConsoleAccountBlock';
import { ConsoleNav } from './ConsoleNav';

interface ConsoleMobileDrawerProps {
  readonly user: UserProfile;
  readonly onClose: () => void;
}

export const ConsoleMobileDrawer = memo(function ConsoleMobileDrawer({
  user,
  onClose,
}: ConsoleMobileDrawerProps) {
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <button
        type="button"
        aria-label="Close navigation overlay"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Console navigation drawer"
        className="relative z-10 flex h-full w-[min(19rem,86vw)] flex-col border-r border-zinc-800/80 bg-[#0c0c0f] shadow-2xl"
      >
        <div className="flex items-center justify-end px-4 pt-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ConsoleNav onNavigate={onClose} />
        </div>
        <ConsoleAccountBlock user={user} />
      </aside>
    </div>
  );
});
