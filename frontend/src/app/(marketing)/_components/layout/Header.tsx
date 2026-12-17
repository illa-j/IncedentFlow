'use client';

import { Menu, X } from 'lucide-react';
import { Logo } from '@/shared/components/layout/Logo';
import { cx } from '@/shared/lib/cx';
import { HeaderActions } from './header/HeaderActions';
import { HeaderNavigation } from './header/HeaderNavigation';
import { MobileNavigationMenu } from './header/MobileNavigationMenu';
import { useHeaderMobileMenu } from './header/useHeaderMobileMenu';
import { useHeaderScroll } from './header/useHeaderScroll';

export function Header() {
  const scrolled = useHeaderScroll();
  const {
    mobileOpen,
    toggleMobileMenu,
    headerRef,
    menuButtonRef,
    handleMobileLink,
  } = useHeaderMobileMenu();

  return (
    <header
      ref={headerRef}
      className={cx(
        'sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md',
        'transition-shadow duration-300',
        scrolled && 'shadow-[0_18px_50px_-30px_rgba(0,0,0,0.95)]',
      )}
    >
      <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center px-5 sm:px-8 lg:px-12">
        <a
          href="#top"
          onClick={(event) => {
            if (mobileOpen) handleMobileLink(event, '#top');
          }}
          className="focus-ring flex items-center gap-2.5 rounded-md text-zinc-50"
        >
          <Logo className="flex items-center gap-2.5" priority />
          <span className="sr-only">— home</span>
        </a>

        <HeaderNavigation />

        <div className="ml-auto flex items-center gap-2">
          <HeaderActions />

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={toggleMobileMenu}
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white nav:hidden"
          >
            {mobileOpen ? (
              <X aria-hidden="true" size={17} strokeWidth={1.8} />
            ) : (
              <Menu aria-hidden="true" size={17} strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      <MobileNavigationMenu open={mobileOpen} onNavigate={handleMobileLink} />
    </header>
  );
}
