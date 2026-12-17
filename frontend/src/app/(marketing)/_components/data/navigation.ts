export interface NavigationItem {
  readonly href: string;
  readonly label: string;
}

export const PRIMARY_NAVIGATION: readonly NavigationItem[] = [
  { href: '#monitors', label: 'Monitors' },
  { href: '#incidents', label: 'Incidents' },
  { href: '#status', label: 'Status Page' },
  { href: '#pricing', label: 'Pricing & Telegram' },
] as const;

export const SIGNUP_PATH = '/signup';

export const ACCOUNT_LINKS = {
  login: '/login',
  signup: SIGNUP_PATH,
} as const;
