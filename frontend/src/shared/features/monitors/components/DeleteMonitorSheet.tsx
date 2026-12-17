'use client';

import { Loader2, Trash2 } from 'lucide-react';
import { Sheet } from '@/shared/components/ui/Sheet';
import { FORM_ALERT_CLASSES } from '@/shared/lib/form-styles';
import type { Monitor } from '../schemas';

interface DeleteMonitorSheetProps {
  readonly monitor: Monitor | null;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm: () => void;
  readonly pending: boolean;
  readonly error: string | null;
}

export function DeleteMonitorSheet({
  monitor,
  open,
  onOpenChange,
  onConfirm,
  pending,
  error,
}: DeleteMonitorSheetProps) {
  if (!open || monitor === null) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>Delete monitor</Sheet.Title>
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
          <p className="mt-4 first:mt-0 text-[13px] leading-6 text-zinc-300">
            Deleting{' '}
            <strong className="font-medium text-zinc-100">
              {monitor?.name}
            </strong>{' '}
            permanently removes its check history, hourly stats, incidents and
            status-page links. Monitoring and incident alerts for this endpoint
            stop immediately.
          </p>
          <p className="mt-3 text-[12.5px] leading-5 text-zinc-400">
            If you only want to pause checks temporarily, close this dialog and
            use Pause monitoring instead.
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
              {pending ? 'Deleting…' : 'Delete monitor'}
            </button>
          </div>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  );
}
