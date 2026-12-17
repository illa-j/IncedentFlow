export function StatCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111714] px-4 py-4">
      <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </dt>
      <dd className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">
        {value}
      </dd>
    </div>
  );
}
