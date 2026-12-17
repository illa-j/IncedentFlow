import type { MetadataRoute } from 'next';
import { buildAbsoluteUrl } from '@/shared/lib/site';
import { getRequestSiteUrl } from '@/shared/lib/site-server';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = await getRequestSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/console', '/api/'],
      },
    ],
    sitemap: buildAbsoluteUrl(siteUrl, '/sitemap.xml'),
    host: siteUrl,
  };
}
