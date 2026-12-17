import type { MetadataRoute } from 'next';
import { buildAbsoluteUrl } from '@/shared/lib/site';
import { getRequestSiteUrl } from '@/shared/lib/site-server';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = await getRequestSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: buildAbsoluteUrl(siteUrl, '/'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: buildAbsoluteUrl(siteUrl, '/login'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: buildAbsoluteUrl(siteUrl, '/signup'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];
}
