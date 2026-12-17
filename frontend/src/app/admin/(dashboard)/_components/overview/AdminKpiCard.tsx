import { memo } from 'react';

interface AdminKpiCardProps {
  readonly label: string;
  readonly value: string | number;
  readonly hint?: string;
}

export const AdminKpiCard = memo(function AdminKpiCard({
  label,
  value,
  hint,
}: AdminKpiCardProps) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] px-4 py-4">
      <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </p>
      <p className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">
        {value}
      </p>
      {hint ? (
        <p className="mt-2 text-[11.5px] leading-4 text-zinc-400">{hint}</p>
      ) : null}
    </div>
  );
});
