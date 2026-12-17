import { memo } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import type { StatusPage } from '@/shared/features/status-pages/schemas';
import { formatDateTime } from '@/shared/lib/format';

export const StatusPageCard = memo(function StatusPageCard({
  page,
}: {
  readonly page: StatusPage;
}) {
  return (
    <li>
      <article className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5 transition-colors hover:border-zinc-700">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="break-words text-[17px] font-semibold tracking-[-0.02em] text-zinc-50">
                <Link
                  href={`/console/status-pages/${page.id}`}
                  className="focus-ring rounded-sm hover:text-indigo-200"
                >
                  {page.title}
                </Link>
              </h2>
              <Badge tone={page.is_public ? 'success' : 'neutral'}>
                {page.is_public ? 'Public' : 'Private'}
              </Badge>
            </div>
            <p className="mt-1 font-mono text-[11.5px] text-zinc-400">
              /status/{page.slug}
            </p>
            {page.description ? (
              <p className="mt-2.5 max-w-2xl text-[13px] leading-6 text-zinc-400">
                {page.description}
              </p>
            ) : null}
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-[10.5px] text-zinc-400">
              <div className="flex gap-1.5">
                <dt>Monitors</dt>
                <dd>{page.monitor_ids.length}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Updated</dt>
                <dd>{formatDateTime(page.updated_at)}</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <Link
              href={`/console/status-pages/${page.id}`}
              className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-3.5 text-[12.5px] font-medium"
            >
              <ArrowUpRight aria-hidden="true" size={14} strokeWidth={2} />
              Manage page
            </Link>
            {page.is_public ? (
              <Link
                href={`/status/${page.slug}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-3.5 text-[12.5px] font-medium"
              >
                <ExternalLink aria-hidden="true" size={14} strokeWidth={2} />
                Open public page
              </Link>
            ) : null}
          </div>
        </div>
      </article>
    </li>
  );
});
