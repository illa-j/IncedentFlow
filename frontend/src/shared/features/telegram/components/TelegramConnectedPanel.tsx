'use client';

import { memo } from 'react';
import { Bell, BellOff, Send, Unlink } from 'lucide-react';
import { formatDateTime } from '@/shared/lib/format';
import type { TelegramStatus } from '../schemas';

interface TelegramConnectedPanelProps {
  readonly status: TelegramStatus;
  readonly notificationsPending: boolean;
  readonly testPending: boolean;
  readonly unlinkPending: boolean;
  readonly onToggleNotifications: () => void;
  readonly onSendTest: () => void;
  readonly onUnlink: () => void;
}

export const TelegramConnectedPanel = memo(function TelegramConnectedPanel({
  status,
  notificationsPending,
  testPending,
  unlinkPending,
  onToggleNotifications,
  onSendTest,
  onUnlink,
}: TelegramConnectedPanelProps) {
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3">
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Chat
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-zinc-100">
            {status.telegram_username
              ? `@${status.telegram_username}`
              : 'Telegram chat'}
          </dd>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3">
          <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-zinc-400">
            Linked
          </dt>
          <dd className="mt-1 font-mono text-[11.5px] text-zinc-300">
            {formatDateTime(status.linked_at)}
          </dd>
        </div>
      </dl>

      {!status.notifications_enabled ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-[12.5px] leading-5 text-amber-200"
        >
          <BellOff
            aria-hidden="true"
            size={15}
            strokeWidth={1.9}
            className="mt-0.5 shrink-0"
          />
          Alerts are paused for this chat. Monitoring and incidents continue
          normally.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onToggleNotifications}
          disabled={notificationsPending}
          className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status.notifications_enabled ? (
            <BellOff aria-hidden="true" size={14} strokeWidth={2} />
          ) : (
            <Bell aria-hidden="true" size={14} strokeWidth={2} />
          )}
          {notificationsPending
            ? 'Saving…'
            : status.notifications_enabled
              ? 'Pause alerts'
              : 'Resume alerts'}
        </button>
        <button
          type="button"
          onClick={onSendTest}
          disabled={testPending}
          className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send aria-hidden="true" size={14} strokeWidth={2} />
          {testPending ? 'Sending…' : 'Send test message'}
        </button>
        <button
          type="button"
          onClick={onUnlink}
          disabled={unlinkPending}
          className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/30 bg-rose-500/[0.06] px-4 text-[13px] font-medium text-rose-200 transition-colors hover:border-rose-400/50 hover:bg-rose-500/[0.12] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Unlink aria-hidden="true" size={14} strokeWidth={2} />
          {unlinkPending ? 'Disconnecting…' : 'Disconnect'}
        </button>
      </div>
    </div>
  );
});
