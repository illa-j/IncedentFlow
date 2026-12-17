'use client';

import { memo } from 'react';
import Link from 'next/link';
import type { StatusPage } from '@/shared/features/status-pages/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const StatusPageDetailsCard = memo(function StatusPageDetailsCard({
  page,
}: {
  readonly page: StatusPage;
}) {
  return (
    <section
      aria-labelledby="status-page-overview-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <h2
        id="status-page-overview-heading"
        className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-50"
      >
        Page details
      </h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Description
          </dt>
          <dd className="mt-1 whitespace-pre-line text-[13px] leading-6 text-zinc-300">
            {page.description || 'No description yet.'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Visibility
          </dt>
          <dd className="mt-1 text-[13px] leading-6 text-zinc-300">
            {page.is_public ? (
              <>
                Public at{' '}
                <Link
                  href={`/status/${page.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring rounded-sm font-mono text-[12px] text-indigo-300 underline decoration-indigo-400/50 underline-offset-4 hover:text-indigo-200"
                >
                  /status/{page.slug}
                </Link>
              </>
            ) : (
              'Private — the public link is disabled until you publish the page.'
            )}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Created
          </dt>
          <dd className="mt-1 font-mono text-[11.5px] text-zinc-300">
            {formatDateTime(page.created_at)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Updated
          </dt>
          <dd className="mt-1 font-mono text-[11.5px] text-zinc-300">
            {formatDateTime(page.updated_at)}
          </dd>
        </div>
      </dl>
    </section>
  );
});
