export function TelegramResolvedBubble() {
  return (
    <div className="max-w-[94%] rounded-2xl rounded-tl-md border border-zinc-800/80 bg-[#141417] px-4 py-3.5 sm:max-w-[88%] sm:px-5">
      <p className="flex items-center gap-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-emerald-300">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-emerald-400"
        />
        Resolved · 4m 12s
      </p>
      <p className="mt-2.5 text-[13px] leading-6 text-zinc-300">
        Webhooks are healthy again. The timeline is saved and your{' '}
        <span className="text-zinc-100">Status Page</span> is back to
        operational.
      </p>
    </div>
  );
}
