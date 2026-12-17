import { TelegramAlertBubble } from './TelegramAlertBubble';
import { TelegramComposer } from './TelegramComposer';
import { TelegramMockHeader } from './TelegramMockHeader';
import { TelegramResolvedBubble } from './TelegramResolvedBubble';
import { TelegramUserBubble } from './TelegramUserBubble';

export function TelegramMock() {
  return (
    <div className="relative">
      <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-2 shadow-[0_50px_110px_-55px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-3">
        <div className="overflow-hidden rounded-[14px] border border-zinc-800/70 bg-[#0b0b0e]">
          <TelegramMockHeader />

          <div className="space-y-3 px-4 py-5 sm:px-5 sm:py-6">
            <TelegramAlertBubble />
            <TelegramUserBubble />
            <TelegramResolvedBubble />
          </div>

          <TelegramComposer />
        </div>
      </div>
    </div>
  );
}
