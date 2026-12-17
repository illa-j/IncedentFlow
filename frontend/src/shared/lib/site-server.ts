import { headers } from 'next/headers';
import { normalizeSiteUrl } from './site';

function isLoopbackSiteUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname;
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

/**
 * Returns the public site URL for metadata and JSON-LD.
 *
 * An explicitly configured non-localhost NEXT_PUBLIC_SITE_URL always wins.
 * Otherwise the request host is used, so Docker/ngrok/preview domains do not
 * emit localhost canonical or Open Graph URLs. When the app is hosted behind a
 * reverse proxy, nginx forwards Host and X-Forwarded-Proto to Next.js.
 */
export async function getRequestSiteUrl(): Promise<string> {
  const configured = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL ?? '');
  if (configured && !isLoopbackSiteUrl(configured)) {
    return configured;
  }

  const headerStore = await headers();
  const host = (
    headerStore.get('x-forwarded-host') ??
    headerStore.get('host') ??
    ''
  )
    .split(',')[0]
    ?.trim();
  const forwardedProto = (headerStore.get('x-forwarded-proto') ?? '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  const proto = forwardedProto === 'https' ? 'https' : 'http';

  if (host) {
    return normalizeSiteUrl(`${proto}://${host}`);
  }

  return configured || 'http://localhost:3000';
}
