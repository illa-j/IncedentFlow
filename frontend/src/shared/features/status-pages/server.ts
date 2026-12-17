import { getInternalApiUrl } from '@/shared/lib/server-api';
import { publicStatusPageSchema, type PublicStatusPage } from './schemas';

export type PublicStatusPageLoadResult =
  | { readonly kind: 'found'; readonly page: PublicStatusPage }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error' };

/**
 * Server-side loader for public status pages. The backend response is cached
 * for 30 seconds via Next's data cache so SSR HTML contains real status data
 * while 404s and metadata can be resolved before the response is sent.
 */
export async function loadPublicStatusPage(
  slug: string,
): Promise<PublicStatusPageLoadResult> {
  try {
    const response = await fetch(
      `${getInternalApiUrl()}/public/status/${encodeURIComponent(slug)}`,
      { next: { revalidate: 30 } },
    );
    if (response.status === 404) {
      return { kind: 'not-found' };
    }
    if (!response.ok) {
      return { kind: 'error' };
    }
    const parsed = publicStatusPageSchema.safeParse(await response.json());
    if (!parsed.success) {
      return { kind: 'error' };
    }
    return { kind: 'found', page: parsed.data };
  } catch {
    return { kind: 'error' };
  }
}
