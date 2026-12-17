'use client';

import { memo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Activity,
  CreditCard,
  Globe,
  Plus,
  Settings,
  Siren,
} from 'lucide-react';
import { Logo } from '@/shared/components/layout/Logo';
import { useWorkspaceStore } from '@/shared/features/monitors/store/workspace-store';
import { cx } from '@/shared/lib/cx';
import {
  getCurrentPathname,
  subscribePathname,
} from '@/shared/lib/navigation-path-store';

interface ConsoleNavProps {
  readonly onNavigate?: () => void;
}

interface ConsoleNavItemProps {
  readonly href: string;
  readonly label: string;
  readonly icon: typeof Activity;
  readonly onNavigate?: () => void;
}

const NAV_ITEMS: readonly {
  readonly href: string;
  readonly label: string;
  readonly icon: typeof Activity;
}[] = [
  { href: '/console', label: 'Monitors', icon: Activity },
  { href: '/console/incidents', label: 'Incidents', icon: Siren },
  { href: '/console/status-pages', label: 'Status pages', icon: Globe },
  { href: '/console/billing', label: 'Billing', icon: CreditCard },
  { href: '/console/settings', label: 'Settings', icon: Settings },
];

const BASE_LINK_CLASSES =
  'focus-ring flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition-colors';
const INACTIVE_LINK_CLASSES = cx(
  BASE_LINK_CLASSES,
  'border-transparent text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-100',
);
const ACTIVE_LINK_CLASSES = cx(
  BASE_LINK_CLASSES,
  'border-indigo-400/25 bg-indigo-500/[0.12] text-indigo-100',
);

function isActive(pathname: string, href: string): boolean {
  if (href === '/console') {
    return pathname === '/console' || pathname.startsWith('/console/monitors');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const ConsoleNavItem = memo(function ConsoleNavItem({
  href,
  label,
  icon: Icon,
  onNavigate,
}: ConsoleNavItemProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = linkRef.current;
    if (!link) return;
    const apply = () => {
      const active = isActive(getCurrentPathname(), href);
      link.className = active ? ACTIVE_LINK_CLASSES : INACTIVE_LINK_CLASSES;
      if (active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    };
    apply();
    return subscribePathname(apply);
  });

  return (
    <li>
      <Link
        ref={linkRef}
        href={href}
        onClick={onNavigate}
        className={INACTIVE_LINK_CLASSES}
      >
        <Icon aria-hidden="true" size={16} strokeWidth={1.9} />
        {label}
      </Link>
    </li>
  );
});

export const ConsoleNav = memo(function ConsoleNav({
  onNavigate,
}: ConsoleNavProps) {
  const recentlyViewed = useWorkspaceStore((state) => state.recentlyViewed);
  const openCreateMonitor = useWorkspaceStore(
    (state) => state.openCreateMonitor,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="focus-ring inline-flex items-center gap-2.5 rounded-md text-zinc-50"
        >
          <Logo className="flex items-center gap-2.5" />
          <span className="sr-only"> — home</span>
        </Link>
        <p className="mt-3 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-zinc-400">
          Uptime console
        </p>
      </div>

      <div className="mt-5 px-3">
        <button
          type="button"
          onClick={() => {
            openCreateMonitor();
            onNavigate?.();
          }}
          className="btn-primary focus-ring inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium tracking-[-0.01em]"
        >
          <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
          Add monitor
        </button>
      </div>

      <nav aria-label="Console navigation" className="mt-6 px-3">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <ConsoleNavItem
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </nav>

      {recentlyViewed.length > 0 ? (
        <section
          aria-labelledby="recent-monitors-heading"
          className="mt-7 min-h-0 px-3"
        >
          <h2
            id="recent-monitors-heading"
            className="px-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-zinc-400"
          >
            Recently viewed
          </h2>
          <ul className="mt-2 space-y-0.5">
            {recentlyViewed.slice(0, 4).map((monitor) => (
              <li key={monitor.id}>
                <Link
                  href={`/console/monitors/${monitor.id}`}
                  onClick={onNavigate}
                  className="focus-ring block truncate rounded-lg px-2 py-1.5 text-[12px] text-zinc-400 transition-colors hover:bg-zinc-900/80 hover:text-zinc-100"
                >
                  {monitor.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-auto" />
    </div>
  );
});
