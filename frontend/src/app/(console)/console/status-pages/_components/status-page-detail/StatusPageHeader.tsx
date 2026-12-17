import { memo } from 'react';
import Link from 'next/link';
import {
  CircleAlert,
  ExternalLink,
  Globe,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import type { StatusPage } from '@/shared/features/status-pages/schemas';
import { BackToStatusPagesLink } from './BackToStatusPagesLink';

interface StatusPageHeaderProps {
  readonly page: StatusPage;
  readonly isUpdating: boolean;
  readonly feedback: string | null;
  readonly actionError: string | null;
  readonly onEdit: () => void;
  readonly onToggleVisibility: () => void;
  readonly onDelete: () => void;
}

export const StatusPageHeader = memo(function StatusPageHeader({
  page,
  isUpdating,
  feedback,
  actionError,
  onEdit,
  onToggleVisibility,
  onDelete,
}: StatusPageHeaderProps) {
  return (
    <div>
      <BackToStatusPagesLink />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="break-words text-balance text-[clamp(1.9rem,3vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
              {page.title}
            </h1>
            <Badge tone={page.is_public ? 'success' : 'neutral'}>
              {page.is_public ? 'Public' : 'Private'}
            </Badge>
          </div>
          <p className="mt-2 break-all font-mono text-[12px] leading-5 text-zinc-400">
            /status/{page.slug}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onEdit}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
          >
            <Pencil aria-hidden="true" size={14} strokeWidth={2} />
            Edit page
          </button>
          <button
            type="button"
            onClick={onToggleVisibility}
            disabled={isUpdating}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUpdating ? (
              <Loader2
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="animate-spin"
              />
            ) : (
              <Globe aria-hidden="true" size={14} strokeWidth={2} />
            )}
            {page.is_public ? 'Make private' : 'Publish page'}
          </button>
          {page.is_public ? (
            <Link
              href={`/status/${page.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
            >
              <ExternalLink aria-hidden="true" size={14} strokeWidth={2} />
              Open public page
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onDelete}
            className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/30 bg-rose-500/[0.06] px-4 text-[12.5px] font-medium text-rose-200 transition-colors hover:border-rose-400/50 hover:bg-rose-500/[0.12]"
          >
            <Trash2 aria-hidden="true" size={14} strokeWidth={2} />
            Delete page
          </button>
        </div>
      </div>

      {feedback ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-emerald-200"
        >
          {feedback}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-rose-200"
        >
          <CircleAlert
            aria-hidden="true"
            size={14}
            strokeWidth={2}
            className="mt-0.5 shrink-0"
          />
          {actionError}
        </p>
      ) : null}
    </div>
  );
});
