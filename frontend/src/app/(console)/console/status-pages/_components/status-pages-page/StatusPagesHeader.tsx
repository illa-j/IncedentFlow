import { Plus } from 'lucide-react';

export function StatusPagesHeader({
  onCreate,
}: {
  readonly onCreate: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
          Console
        </p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
          Status pages
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-[14px] leading-6 text-zinc-400">
          Group monitors into a public status page with live uptime and active
          incident updates.
        </p>
      </div>
      <button
        type="button"
        onClick={onCreate}
        className="btn-primary focus-ring inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium tracking-[-0.01em]"
      >
        <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
        Create status page
      </button>
    </div>
  );
}
