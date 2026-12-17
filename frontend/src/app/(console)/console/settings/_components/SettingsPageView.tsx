'use client';

import { TelegramAlertsCard } from '@/shared/features/telegram/components/TelegramAlertsCard';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export function SettingsPageView() {
  useDocumentTitle('Settings — IncidentFlow');

  return (
    <div>
      <div>
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
          Console
        </p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
          Settings
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-[14px] leading-6 text-zinc-400">
          Manage how IncidentFlow reaches you when a monitor goes down.
        </p>
      </div>

      <div className="mt-8 max-w-3xl">
        <TelegramAlertsCard />
      </div>
    </div>
  );
}
