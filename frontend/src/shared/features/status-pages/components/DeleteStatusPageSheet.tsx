'use client';

import { Loader2, Trash2 } from 'lucide-react';
import { Sheet } from '@/shared/components/ui/Sheet';
import { FORM_ALERT_CLASSES } from '@/shared/lib/form-styles';
import type { StatusPage } from '../schemas';

interface DeleteStatusPageSheetProps {
  readonly page: StatusPage | null;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm: () => void;
  readonly pending: boolean;
  readonly error: string | null;
}

export function DeleteStatusPageSheet({
  page,
  open,
  onOpenChange,
  onConfirm,
  pending,
  error,
}: DeleteStatusPageSheetProps) {
  if (!open || page === null) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>Delete status page</Sheet.Title>
            <Sheet.Description>This action cannot be undone.</Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          {error ? (
            <div role="alert" className={FORM_ALERT_CLASSES}>
              {error}
            </div>
          ) : null}
          <p className="mt-4 text-[13px] leading-6 text-zinc-300 first:mt-0">
            Deleting{' '}
            <strong className="font-medium text-zinc-100">{page?.title}</strong>{' '}
            removes the page at{' '}
            <code className="font-mono text-[12px] text-zinc-200">
              /status/{page?.slug}
            </code>{' '}
            and all links between this page and your monitors. Monitors, checks
            and incidents themselves are not deleted.
          </p>
          <p className="mt-3 text-[12.5px] leading-5 text-zinc-400">
            If you only want to hide the page temporarily, edit it and turn off
            Public page instead.
          </p>
        </Sheet.Body>
        <Sheet.Footer>
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={pending}
              className="btn-secondary focus-ring inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/40 bg-rose-500/15 px-4 text-[13px] font-medium text-rose-100 transition-colors hover:border-rose-400/60 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <Loader2
                  aria-hidden="true"
                  size={14}
                  strokeWidth={2}
                  className="animate-spin"
                />
              ) : (
                <Trash2 aria-hidden="true" size={14} strokeWidth={2} />
              )}
              {pending ? 'Deleting…' : 'Delete status page'}
            </button>
          </div>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  );
}
