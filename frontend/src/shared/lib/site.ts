export const SITE_NAME = 'IncidentFlow';
export const SITE_TITLE =
  'IncidentFlow — uptime monitoring, incidents & Status Page';
export const SITE_DESCRIPTION =
  'Scheduled HTTP uptime checks from 30 seconds, public Status Pages and Telegram alerts with one-tap incident management.';
export const SOCIAL_DESCRIPTION = SITE_DESCRIPTION;
export const OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'IncidentFlow — uptime monitoring, incident alerts and Status Pages',
} as const;

export function normalizeSiteUrl(value: string): string {
  let url = value.trim().replace(/\/+$/, '');
  if (!url) return '';

  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url;
}

export function getSiteUrl(): string {
  return (
    normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL ?? '') ||
    'http://localhost:3000'
  );
}

export function buildAbsoluteUrl(siteUrl: string, path: string): string {
  return new URL(path, `${siteUrl.replace(/\/+$/, '')}/`).toString();
}
