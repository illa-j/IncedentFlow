/**
 * Static, dependency-free counterpart to the WebGL globe. Rendered only when
 * WebGL is unavailable, so the hero still reads as a monitoring network.
 */
export function GlobeFallback() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 grid place-items-center"
    >
      <div className="relative h-[72%] w-[72%] max-h-[33rem] max-w-[33rem]">
        <div className="absolute inset-0 rounded-full border border-zinc-800/90 bg-[radial-gradient(circle_at_34%_28%,#1e1e28_0%,#111116_36%,#08080b_78%)] shadow-[inset_0_0_90px_rgba(99,102,241,0.12),0_40px_100px_-36px_rgba(0,0,0,0.9)]" />
        <div
          className="absolute inset-[3%] rounded-full opacity-70"
          style={{
            backgroundImage:
              'radial-gradient(rgba(52,211,153,0.55) 0.7px, transparent 0.9px)',
            backgroundSize: '7px 7px',
            maskImage:
              'radial-gradient(circle at 50% 50%, #000 46%, transparent 72%)',
          }}
        />
        <div className="absolute inset-[3%] rounded-full bg-[linear-gradient(105deg,transparent_28%,rgba(10,10,14,0.9)_32%,rgba(10,10,14,0.85)_66%,transparent_70%)]" />
        <div className="absolute inset-[-8%] rounded-full border border-dashed border-indigo-400/15" />
        <div className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/10" />
        <div className="absolute inset-0 rounded-full shadow-[inset_0_0_60px_rgba(16,185,129,0.08)]" />
      </div>
    </div>
  );
}
