import { memo } from 'react';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { Logo } from '@/shared/components/layout/Logo';

interface AdminMobileHeaderProps {
  readonly mobileOpen: boolean;
  readonly onOpen: () => void;
}

export const AdminMobileHeader = memo(function AdminMobileHeader({
  mobileOpen,
  onOpen,
}: AdminMobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-zinc-900/70 bg-canvas/85 px-4 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open admin navigation"
        aria-expanded={mobileOpen}
        className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-zinc-800 bg-[#0b0b0e] text-zinc-300"
      >
        <Menu aria-hidden="true" size={17} strokeWidth={1.9} />
      </button>
      <Link href="/admin" className="focus-ring rounded-md text-zinc-50">
        <Logo className="flex items-center gap-2" />
      </Link>
      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
        Admin
      </span>
    </header>
  );
});
