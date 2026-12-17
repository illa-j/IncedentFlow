import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadPublicStatusPage } from '@/shared/features/status-pages/server';
import { OG_IMAGE, SITE_NAME, buildAbsoluteUrl } from '@/shared/lib/site';
import { getRequestSiteUrl } from '@/shared/lib/site-server';
import { PublicStatusPageView } from '../_components/PublicStatusPageView';

const FALLBACK_TITLE = 'Status — IncidentFlow';
const FALLBACK_DESCRIPTION =
  'Current service availability, uptime and active incident updates.';

interface PublicStatusPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({
  params,
}: PublicStatusPageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = await getRequestSiteUrl();
  const canonical = buildAbsoluteUrl(siteUrl, `/status/${slug}`);
  const image = {
    ...OG_IMAGE,
    url: buildAbsoluteUrl(siteUrl, OG_IMAGE.url),
  };
  const result = await loadPublicStatusPage(slug);
  if (result.kind !== 'found') {
    return {
      title: FALLBACK_TITLE,
      description: FALLBACK_DESCRIPTION,
      alternates: { canonical },
      openGraph: {
        type: 'website',
        locale: 'en_US',
        siteName: SITE_NAME,
        url: canonical,
        title: FALLBACK_TITLE,
        description: FALLBACK_DESCRIPTION,
        images: [image],
      },
      twitter: {
        card: 'summary_large_image',
        title: FALLBACK_TITLE,
        description: FALLBACK_DESCRIPTION,
        images: [image.url],
      },
    };
  }

  const title = `${result.page.title} — IncidentFlow Status`;
  const description = result.page.description?.trim() || FALLBACK_DESCRIPTION;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      url: canonical,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.url],
    },
  };
}

export default async function PublicStatusPage({
  params,
}: PublicStatusPageProps) {
  const { slug } = await params;
  const result = await loadPublicStatusPage(slug);
  if (result.kind === 'not-found') {
    notFound();
  }

  return (
    <PublicStatusPageView
      slug={slug}
      initialPage={result.kind === 'found' ? result.page : undefined}
    />
  );
}
