import { cx } from '@/shared/lib/cx';

export const AUTH_CARD_CLASSES =
  'flex w-full max-w-[29rem] flex-col rounded-2xl border border-zinc-800/80 bg-[#111114] p-6 shadow-[0_50px_110px_-60px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-8';

export const KICKER_BASE_CLASSES =
  'font-mono text-[10.5px] font-medium uppercase tracking-[0.16em]';

export const TITLE_CLASSES =
  'mt-4 text-balance text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50';

export const DESCRIPTION_CLASSES =
  'mt-3 text-pretty text-[14px] leading-6 text-zinc-400';

export const SUBMIT_BUTTON_CLASSES =
  'btn-primary focus-ring group inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] px-5 text-[14px] font-medium tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-80';

export const ERROR_TEXT_CLASSES =
  'mt-2 flex items-start gap-1.5 text-[12px] leading-5 text-rose-300';

export const SECONDARY_BUTTON_CLASSES =
  'btn-secondary focus-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] px-5 text-[14px] font-medium tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-70';

export const CARD_FOOTER_LINK_CLASSES =
  'focus-ring rounded-sm font-medium text-indigo-300 transition-colors hover:text-indigo-200';

export const PROVIDER_BUTTON_CLASSES =
  'focus-ring inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-4 text-[13px] font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-70';

export function providerButtonClasses(unavailable: boolean): string {
  return cx(
    PROVIDER_BUTTON_CLASSES,
    unavailable &&
      'border-dashed text-zinc-400 hover:border-zinc-800 hover:bg-[#0b0b0e]',
  );
}
