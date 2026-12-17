import type { ReactNode } from 'react';

export function CurrentPlanStat({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3">
      <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </dt>
      <dd className="mt-1 text-[12.5px] text-zinc-300">{children}</dd>
    </div>
  );
}
