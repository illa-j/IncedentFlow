'use client';

import { usePublicStatusPage } from '@/shared/features/status-pages/hooks';
import type { PublicStatusPage } from '@/shared/features/status-pages/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { ApiError } from '@/shared/lib/api-client';
import { OverallStatusCard } from './OverallStatusCard';
import { PublicActiveIncidentsSection } from './PublicActiveIncidentsSection';
import { PublicMonitorsSection } from './PublicMonitorsSection';
import { PublicStatusPageError } from './PublicStatusPageError';
import { PublicStatusPageFooter } from './PublicStatusPageFooter';
import { PublicStatusPageHeader } from './PublicStatusPageHeader';
import { PublicStatusPageHero } from './PublicStatusPageHero';
import { PublicStatusPageLoading } from './PublicStatusPageLoading';

interface PublicStatusPageViewProps {
  readonly slug: string;
  readonly initialPage?: PublicStatusPage;
}

export function PublicStatusPageView({
  slug,
  initialPage,
}: PublicStatusPageViewProps) {
  const query = usePublicStatusPage(slug, initialPage);
  const page = query.data;

  useDocumentTitle(
    page ? `${page.title} — IncidentFlow Status` : 'Status — IncidentFlow',
  );

  const notFound =
    query.error instanceof ApiError && query.error.status === 404;

  return (
    <main id="public-status-main" className="min-h-svh bg-canvas text-zinc-100">
      <a href="#public-status-content" className="skip-link">
        Skip to content
      </a>
      <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 lg:py-12">
        <PublicStatusPageHeader
          showRefresh={Boolean(page)}
          isFetching={query.isFetching}
          onRefresh={() => void query.refetch()}
        />

        <div id="public-status-content" className="mt-10">
          {!page ? (
            query.isError ? (
              <PublicStatusPageError
                notFound={notFound}
                error={query.error}
                onRetry={notFound ? undefined : () => void query.refetch()}
              />
            ) : (
              <PublicStatusPageLoading />
            )
          ) : (
            <>
              <PublicStatusPageHero page={page} />
              <OverallStatusCard monitors={page.monitors} />
              <PublicActiveIncidentsSection incidents={page.active_incidents} />
              <PublicMonitorsSection monitors={page.monitors} />
              <PublicStatusPageFooter />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
