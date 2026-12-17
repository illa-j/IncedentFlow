'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Sheet } from '@/shared/components/ui/Sheet';
import { FORM_ALERT_CLASSES } from '@/shared/lib/form-styles';

interface AdminConfirmSheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly pending?: boolean;
  readonly error?: string | null;
  readonly danger?: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly children?: ReactNode;
}

export function AdminConfirmSheet({
  open,
  title,
  description,
  confirmLabel,
  pending = false,
  error = null,
  danger = false,
  onClose,
  onConfirm,
  children,
}: AdminConfirmSheetProps) {
  if (!open) return null;

  return (
    <Sheet open onOpenChange={(next) => (next ? undefined : onClose())}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>{title}</Sheet.Title>
            <Sheet.Description>{description}</Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          {error ? (
            <div role="alert" className={`${FORM_ALERT_CLASSES} mb-4`}>
              {error}
            </div>
          ) : null}
          {children}
        </Sheet.Body>
        <Sheet.Footer>
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="btn-secondary focus-ring inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className={
                danger
                  ? 'focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/40 bg-rose-500/15 px-4 text-[13px] font-medium text-rose-100 transition-colors hover:border-rose-400/60 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-60'
                  : 'btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60'
              }
            >
              {pending ? (
                <Loader2
                  aria-hidden="true"
                  size={14}
                  strokeWidth={2}
                  className="animate-spin"
                />
              ) : null}
              {pending ? 'Working…' : confirmLabel}
            </button>
          </div>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  );
}
