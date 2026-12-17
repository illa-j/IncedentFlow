'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { X } from 'lucide-react';
import { cx } from '@/shared/lib/cx';

interface SheetContextValue {
  readonly open: boolean;
  readonly titleId: string;
  readonly descriptionId: string;
  readonly contentRef: RefObject<HTMLDivElement | null>;
  readonly close: () => void;
}

const SheetContext = createContext<SheetContextValue | null>(null);

function useSheetContext(): SheetContextValue {
  const context = useContext(SheetContext);
  if (!context) {
    throw new Error('Sheet components must be used inside <Sheet>');
  }
  return context;
}

interface SheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly children: ReactNode;
}

function SheetRoot({ open, onOpenChange, children }: SheetProps) {
  const titleId = useId();
  const descriptionId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  // Keep the latest callback without changing `close` identity (and without
  // re-running the focus effect) when a parent passes an inline handler.
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);
  const close = useCallback(() => onOpenChangeRef.current(false), []);

  const value = useMemo<SheetContextValue>(
    () => ({
      open,
      titleId,
      descriptionId,
      contentRef,
      close,
    }),
    [open, titleId, descriptionId, close],
  );

  return (
    <SheetContext.Provider value={value}>{children}</SheetContext.Provider>
  );
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

interface SheetContentProps {
  readonly children: ReactNode;
  readonly className?: string;
}

function SheetContent({ children, className }: SheetContentProps) {
  const { open, titleId, descriptionId, contentRef, close } = useSheetContext();

  useEffect(() => {
    if (!open) return;
    const panel = contentRef.current;
    if (!panel) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.focus();

    const getFocusable = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!panel.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
        return;
      }

      if (event.shiftKey) {
        if (active === panel || active === first || !panel.contains(active)) {
          event.preventDefault();
          last?.focus();
        }
      } else if (active === last || active === panel) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open, contentRef, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close dialog overlay"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[2px]"
      />
      <div
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className={cx(
          'relative z-10 flex h-full w-full max-w-lg flex-col border-l border-zinc-800/80 bg-[#111114] shadow-[-30px_0_80px_-40px_rgba(0,0,0,0.9)] outline-none',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

function SheetHeader({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-zinc-800/70 px-6 py-5">
      {children}
    </div>
  );
}

function SheetTitle({ children }: { readonly children: ReactNode }) {
  const { titleId } = useSheetContext();
  return (
    <h2
      id={titleId}
      className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-50"
    >
      {children}
    </h2>
  );
}

function SheetDescription({ children }: { readonly children: ReactNode }) {
  const { descriptionId } = useSheetContext();
  return (
    <p id={descriptionId} className="mt-1 text-[13px] leading-5 text-zinc-400">
      {children}
    </p>
  );
}

function SheetBody({ children }: { readonly children: ReactNode }) {
  return <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>;
}

function SheetFooter({ children }: { readonly children: ReactNode }) {
  return (
    <div className="border-t border-zinc-800/70 px-6 py-4">{children}</div>
  );
}

function SheetClose({ className }: { readonly className?: string }) {
  const { close } = useSheetContext();
  return (
    <button
      type="button"
      onClick={close}
      aria-label="Close"
      className={cx(
        'focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100',
        className,
      )}
    >
      <X aria-hidden="true" size={16} strokeWidth={2} />
    </button>
  );
}

export const Sheet = Object.assign(SheetRoot, {
  Content: SheetContent,
  Header: SheetHeader,
  Title: SheetTitle,
  Description: SheetDescription,
  Body: SheetBody,
  Footer: SheetFooter,
  Close: SheetClose,
});
