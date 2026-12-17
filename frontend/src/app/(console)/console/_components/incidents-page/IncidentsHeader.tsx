export function IncidentsHeader() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
          Console
        </p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
          Incidents
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-[14px] leading-6 text-zinc-400">
          Outages opened automatically by probes and manually by your team, with
          their full timeline.
        </p>
      </div>
    </div>
  );
}
