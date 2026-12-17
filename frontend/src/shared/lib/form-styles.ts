import { cx } from '@/shared/lib/cx';

export const FORM_LABEL_CLASSES =
  'mb-1.5 block text-[12.5px] font-medium text-zinc-200';
export const FORM_INPUT_CLASSES =
  'h-11 w-full rounded-xl border bg-[#0b0b0e] px-3.5 text-[14px] text-zinc-100 transition-colors placeholder:text-zinc-400 focus:outline-none focus:ring-2';
export const FORM_INPUT_NORMAL_CLASSES =
  'border-zinc-800 hover:border-zinc-700 focus:border-indigo-400/70 focus:ring-indigo-400/25';
export const FORM_INPUT_ERROR_CLASSES =
  'border-rose-500/60 hover:border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/20';
export const FORM_TEXTAREA_CLASSES = 'min-h-[112px] resize-y py-2.5';
export const FORM_ERROR_CLASSES =
  'mt-1.5 flex items-start gap-1.5 text-[12px] leading-5 text-rose-300';
export const FORM_ALERT_CLASSES =
  'rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-rose-200';
export const FORM_SUCCESS_CLASSES =
  'rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3.5 py-3 text-[12.5px] leading-5 text-emerald-200';
export const FORM_PRIMARY_BUTTON_CLASSES =
  'btn-primary focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-5 text-[13.5px] font-medium tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-70';
export const FORM_SECONDARY_BUTTON_CLASSES =
  'btn-secondary focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-5 text-[13.5px] font-medium tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-70';
export const FORM_HELPER_CLASSES =
  'mt-1.5 text-[11.5px] leading-4 text-zinc-400';

export function formInputClasses(invalid: boolean, extra?: string): string {
  return cx(
    FORM_INPUT_CLASSES,
    invalid ? FORM_INPUT_ERROR_CLASSES : FORM_INPUT_NORMAL_CLASSES,
    extra,
  );
}
