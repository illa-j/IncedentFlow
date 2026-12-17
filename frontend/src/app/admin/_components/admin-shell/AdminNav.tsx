'use client';

import { memo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Activity,
  CreditCard,
  Globe,
  LayoutDashboard,
  ScrollText,
  Server,
  Shield,
  Siren,
  Users,
} from 'lucide-react';
import { cx } from '@/shared/lib/cx';
import {
  getCurrentPathname,
  subscribePathname,
} from '@/shared/lib/navigation-path-store';

interface AdminNavProps {
  readonly isOwner: boolean;
  readonly onNavigate?: () => void;
}

interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: typeof LayoutDashboard;
  readonly ownerOnly?: boolean;
}

interface AdminNavItemProps {
  readonly href: string;
  readonly label: string;
  readonly icon: typeof LayoutDashboard;
  readonly onNavigate?: () => void;
}

const ITEMS: readonly NavItem[] = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { href: '/admin/monitors', label: 'Monitors', icon: Activity },
  { href: '/admin/incidents', label: 'Incidents', icon: Siren },
  { href: '/admin/status-pages', label: 'Status pages', icon: Globe },
  { href: '/admin/admins', label: 'Admins', icon: Shield, ownerOnly: true },
  { href: '/admin/system', label: 'System', icon: Server },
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
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

const AdminNavItem = memo(function AdminNavItem({
  href,
  label,
  icon: Icon,
  onNavigate,
}: AdminNavItemProps) {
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

export const AdminNav = memo(function AdminNav({
  isOwner,
  onNavigate,
}: AdminNavProps) {
  const visibleItems = ITEMS.filter((item) => !item.ownerOnly || isOwner);

  return (
    <nav aria-label="Admin navigation" className="mt-5 px-3">
      <ul className="space-y-1">
        {visibleItems.map((item) => (
          <AdminNavItem
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  );
});
