import { Logo } from '@/shared/components/layout/Logo';

export function FooterBrand() {
  return (
    <div className="lg:col-span-5">
      <a
        href="#top"
        className="focus-ring inline-flex items-center gap-2.5 rounded-md text-zinc-50"
      >
        <Logo className="flex items-center gap-2.5" />
        <span className="sr-only"> — back to top</span>
      </a>

      <p className="mt-5 max-w-sm text-[13.5px] leading-6 text-zinc-400">
        Know the second your site or API goes down — and resolve incidents
        straight from Telegram.
      </p>
    </div>
  );
}
