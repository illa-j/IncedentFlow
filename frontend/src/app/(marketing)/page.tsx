import type { Metadata } from 'next';
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SOCIAL_DESCRIPTION,
  buildAbsoluteUrl,
} from '@/shared/lib/site';
import { getRequestSiteUrl } from '@/shared/lib/site-server';
import { Footer } from './_components/layout/Footer';
import { Header } from './_components/layout/Header';
import { Faq } from './_components/sections/Faq';
import { FinalCta } from './_components/sections/FinalCta';
import { Hero } from './_components/sections/Hero';
import { Incidents } from './_components/sections/Incidents';
import { Monitors } from './_components/sections/Monitors';
import { Pricing } from './_components/sections/Pricing';
import { StatusPageSection } from './_components/sections/StatusPage';

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getRequestSiteUrl();
  const canonical = buildAbsoluteUrl(siteUrl, '/');
  const image = {
    ...OG_IMAGE,
    url: buildAbsoluteUrl(siteUrl, OG_IMAGE.url),
  };

  return {
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      url: canonical,
      title: SITE_TITLE,
      description: SOCIAL_DESCRIPTION,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_TITLE,
      description: SOCIAL_DESCRIPTION,
      images: [image.url],
    },
  };
}

export default async function HomePage() {
  const siteUrl = await getRequestSiteUrl();
  const siteRoot = buildAbsoluteUrl(siteUrl, '/');
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: siteRoot,
      logo: buildAbsoluteUrl(siteUrl, '/brand/incidentflow-mark.png'),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: siteRoot,
      description: SITE_DESCRIPTION,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: siteRoot,
      description: SITE_DESCRIPTION,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        description: 'Free Starter plan',
      },
    },
  ];

  return (
    <div
      id="top"
      tabIndex={-1}
      className="relative min-h-svh overflow-x-clip bg-canvas outline-none"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <Monitors />
        <Incidents />
        <StatusPageSection />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
