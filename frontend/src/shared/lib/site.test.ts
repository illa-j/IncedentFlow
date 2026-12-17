import { describe, expect, it } from 'vitest';
import { buildAbsoluteUrl, normalizeSiteUrl } from './site';

describe('site URL helpers', () => {
  it('normalizes configured URLs and strips trailing slashes', () => {
    expect(normalizeSiteUrl('example.com/')).toBe('https://example.com');
    expect(normalizeSiteUrl('https://example.com///')).toBe(
      'https://example.com',
    );
    expect(normalizeSiteUrl('')).toBe('');
  });

  it('builds absolute canonical, image and sitemap URLs', () => {
    const siteUrl = 'https://app.example.com';
    expect(buildAbsoluteUrl(siteUrl, '/')).toBe('https://app.example.com/');
    expect(buildAbsoluteUrl(siteUrl, '/og-image.png')).toBe(
      'https://app.example.com/og-image.png',
    );
    expect(buildAbsoluteUrl(siteUrl, '/status/acme')).toBe(
      'https://app.example.com/status/acme',
    );
  });
});
