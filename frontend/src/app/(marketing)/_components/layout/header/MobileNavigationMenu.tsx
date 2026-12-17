import type { MouseEvent as ReactMouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ACCOUNT_LINKS, PRIMARY_NAVIGATION } from '../../data/navigation';
import { ButtonLink } from '../../ui/ButtonLink';

interface MobileNavigationMenuProps {
  readonly open: boolean;
  readonly onNavigate: (
    event: ReactMouseEvent<HTMLAnchorElement>,
    href: string,
  ) => void;
}

export function MobileNavigationMenu({
  open,
  onNavigate,
}: MobileNavigationMenuProps) {
  return (
    <div
      id="mobile-navigation"
      hidden={!open}
      className="mobile-menu-panel absolute inset-x-0 top-full h-[calc(100svh-4rem)] overflow-y-auto overscroll-contain border-b border-zinc-800/80 bg-[#09090b] nav:hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -bottom-40 -right-32 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14),rgba(16,185,129,0.035)_48%,transparent_70%)] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-zinc-800/80 to-transparent" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1440px] flex-col px-5 pb-6 pt-4 sm:px-8">
        <nav aria-label="Mobile navigation">
          <ul className="flex flex-col">
            {PRIMARY_NAVIGATION.map((item, index) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(event) => onNavigate(event, item.href)}
                  className="focus-ring group flex items-center justify-between rounded-lg border-b border-zinc-800/60 px-2 py-3.5 text-[15px] font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  <span className="flex items-baseline gap-3">
                    <span
                      aria-hidden="true"
                      className="font-mono text-[10px] tabular-nums text-zinc-400"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    size={14}
                    strokeWidth={1.8}
                    className="text-zinc-500 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-300"
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-2.5">
          <ButtonLink
            href={ACCOUNT_LINKS.login}
            variant="secondary"
            size="lg"
            prefetch={false}
            onClick={(event) => onNavigate(event, ACCOUNT_LINKS.login)}
          >
            Sign in
          </ButtonLink>
          <ButtonLink
            href={ACCOUNT_LINKS.signup}
            variant="primary"
            size="lg"
            prefetch={false}
            onClick={(event) => onNavigate(event, ACCOUNT_LINKS.signup)}
          >
            Start for free
            <ArrowUpRight
              aria-hidden="true"
              size={14}
              strokeWidth={2}
              className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </ButtonLink>
        </div>

        <div className="mt-auto pt-10">
          <div className="flex items-center border-t border-zinc-800/70 pt-4">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
              <span
                aria-hidden="true"
                className="status-pulse relative h-1.5 w-1.5 rounded-full bg-operational"
              />
              All systems operational
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
