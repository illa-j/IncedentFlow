import Image from 'next/image';
import { Send } from 'lucide-react';

export function TelegramMockHeader() {
  return (
    <div className="flex items-center gap-3 border-b border-zinc-800/70 px-4 py-3.5 sm:px-5">
      <Image
        src="/brand/incidentflow-mark.png"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        sizes="32px"
        draggable={false}
        className="h-8 w-8 shrink-0 rounded-full border border-zinc-800 bg-zinc-950 p-0.5"
      />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium tracking-[-0.01em] text-zinc-100">
          IncidentFlow Bot
        </p>
        <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">
          @incidentflow_bot · bot
        </p>
      </div>
      <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-zinc-400">
        <Send aria-hidden="true" size={10} strokeWidth={1.9} />
        Telegram
      </span>
    </div>
  );
}
