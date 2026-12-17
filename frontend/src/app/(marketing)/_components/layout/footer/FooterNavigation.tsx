import Link from 'next/link';
import { ACCOUNT_LINKS } from '../../data/navigation';

const LINK_CLASSES =
  'focus-ring rounded-sm transition-colors hover:text-zinc-100';

const PRODUCT_LINKS = [
  { href: '#monitors', label: 'Monitors' },
  { href: '#incidents', label: 'Incidents' },
  { href: '#status', label: 'Status Page' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
] as const;

const START_LINKS = [
  { href: ACCOUNT_LINKS.signup, label: 'Start for free' },
  { href: ACCOUNT_LINKS.login, label: 'Sign in' },
] as const;

export function FooterNavigation() {
  return (
    <div className="grid grid-cols-2 gap-8 sm:max-w-md lg:col-span-6 lg:col-start-7 lg:justify-self-end lg:gap-16">
      <nav aria-label="Product">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
          Product
        </p>
        <ul className="mt-4 space-y-3">
          {PRODUCT_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className={`${LINK_CLASSES} text-[13px] text-zinc-400`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Account">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
          Get started
        </p>
        <ul className="mt-4 space-y-3">
          {START_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                prefetch={false}
                className={`${LINK_CLASSES} text-[13px] text-zinc-400`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
