import { Check, CheckCheck } from 'lucide-react';

export function TelegramAlertBubble() {
  return (
    <div className="max-w-[94%] rounded-2xl rounded-tl-md border border-zinc-800/80 bg-[#141417] px-4 py-4 sm:max-w-[88%] sm:px-5">
      <p className="flex items-center gap-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-rose-300">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-rose-400"
        />
        Incident opened · #482
      </p>

      <p className="mt-2.5 text-[14.5px] font-medium tracking-[-0.01em] text-zinc-50">
        Webhooks endpoint is down
      </p>

      <dl className="mt-3.5 space-y-2 border-t border-zinc-800/70 pt-3.5 font-mono text-[10.5px] leading-4">
        <div className="flex gap-3">
          <dt className="w-[4.5rem] shrink-0 text-zinc-400">Endpoint</dt>
          <dd className="min-w-0 break-all text-zinc-200">webhooks.acme.dev</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-[4.5rem] shrink-0 text-zinc-400">Status</dt>
          <dd className="text-rose-200">503 Service Unavailable</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-[4.5rem] shrink-0 text-zinc-400">Region</dt>
          <dd className="text-zinc-200">default</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-[4.5rem] shrink-0 text-zinc-400">Detected</dt>
          <dd className="text-zinc-200">Just now · 2 failed checks</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/25 bg-indigo-500/[0.12] px-3 py-2 text-[11.5px] font-medium leading-none text-indigo-100">
          <CheckCheck aria-hidden="true" size={12} strokeWidth={2} />
          Acknowledge
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-500/[0.1] px-3 py-2 text-[11.5px] font-medium leading-none text-emerald-100">
          <Check aria-hidden="true" size={12} strokeWidth={2.2} />
          Resolve
        </span>
      </div>
    </div>
  );
}
