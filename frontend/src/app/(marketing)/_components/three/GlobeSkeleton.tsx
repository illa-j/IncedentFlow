export function GlobeSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 grid place-items-center"
    >
      <div className="relative h-[74%] w-[74%] max-h-[34rem] max-w-[34rem]">
        <div className="absolute inset-0 rounded-full border border-zinc-800/80 bg-[radial-gradient(circle_at_34%_28%,#1b1b24_0%,#111116_38%,#08080b_78%)] shadow-[inset_0_0_80px_rgba(99,102,241,0.09),0_40px_100px_-40px_rgba(0,0,0,0.9)]" />
        <div className="absolute inset-[5%] overflow-hidden rounded-full border border-indigo-400/[0.07]">
          <div className="skeleton-scan absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-indigo-400/15 to-transparent" />
          <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent" />
        </div>
        <div className="skeleton-orbit absolute inset-[-8%] rounded-full border border-dashed border-indigo-400/15" />
        <div className="skeleton-orbit absolute inset-[-20%] rounded-full border border-dashed border-zinc-700/25 [animation-direction:reverse]" />
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex items-center gap-2 rounded-full border border-zinc-800/90 bg-zinc-950/80 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-400 backdrop-blur-sm">
            <span className="h-1 w-1 animate-pulse rounded-full bg-indigo-400" />
            Initializing globe
          </div>
        </div>
      </div>
    </div>
  );
}
