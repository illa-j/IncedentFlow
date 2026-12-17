import { memo } from 'react';
import type { PublicStatusPage } from '@/shared/features/status-pages/schemas';
import { formatUtcDateTime } from '@/shared/lib/format';

export const PublicStatusPageHero = memo(function PublicStatusPageHero({
  page,
}: {
  readonly page: PublicStatusPage;
}) {
  return (
    <div>
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
        Status page
      </p>
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
        {page.title}
      </h1>
      {page.description ? (
        <p className="mt-3 max-w-2xl whitespace-pre-line text-pretty text-[14px] leading-6 text-zinc-400">
          {page.description}
        </p>
      ) : null}
      <p className="mt-3 font-mono text-[10.5px] text-zinc-400">
        Last updated {formatUtcDateTime(page.updated_at)}
      </p>
    </div>
  );
});
