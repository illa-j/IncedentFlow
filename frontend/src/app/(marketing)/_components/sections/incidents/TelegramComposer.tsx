import { Send } from 'lucide-react';

export function TelegramComposer() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex select-none items-center gap-3 border-t border-zinc-800/70 px-4 py-3 sm:px-5"
    >
      <div className="flex h-9 flex-1 items-center rounded-full border border-zinc-800/80 bg-zinc-950/60 px-4 font-mono text-[10px] text-zinc-400">
        Message @incidentflow_bot…
      </div>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-600 text-white shadow-[0_8px_24px_-8px_rgba(99,102,241,0.8)]">
        <Send size={14} strokeWidth={1.9} />
      </span>
    </div>
  );
}
