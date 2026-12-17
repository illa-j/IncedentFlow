'use client';

import { memo } from 'react';
import { Link2, RefreshCw } from 'lucide-react';
import type { TelegramStatus } from '../schemas';

interface TelegramDisconnectedPanelProps {
  readonly status: TelegramStatus;
  readonly linkPending: boolean;
  readonly waitingForStart: boolean;
  readonly pendingDeepLink: string | null;
  readonly isFetching: boolean;
  readonly onConnect: () => void;
  readonly onRefresh: () => void;
}

export const TelegramDisconnectedPanel = memo(
  function TelegramDisconnectedPanel({
    status,
    linkPending,
    waitingForStart,
    pendingDeepLink,
    isFetching,
    onConnect,
    onRefresh,
  }: TelegramDisconnectedPanelProps) {
    return (
      <div className="space-y-4">
        <p className="text-[13px] leading-6 text-zinc-400">
          Connect your Telegram chat to receive incident alerts with Acknowledge
          and Resolve buttons.
        </p>
        {status.bot_username ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onConnect}
              disabled={linkPending}
              className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Link2 aria-hidden="true" size={15} strokeWidth={2.1} />
              {linkPending ? 'Creating link…' : 'Connect Telegram'}
            </button>
            <span className="font-mono text-[11px] text-zinc-400">
              Bot: @{status.bot_username}
            </span>
          </div>
        ) : (
          <p className="rounded-xl border border-zinc-800/80 bg-[#0c0c0f] px-4 py-3 text-[12.5px] text-zinc-400">
            Telegram bot is not configured on this server.
          </p>
        )}

        {waitingForStart && pendingDeepLink ? (
          <div
            role="status"
            className="rounded-xl border border-indigo-400/25 bg-indigo-400/[0.06] px-4 py-3.5 text-[12.5px] leading-5 text-indigo-100"
          >
            <p>
              Telegram opened in a new tab. Press{' '}
              <strong className="font-semibold">Start</strong> in the bot to
              finish connecting this chat.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a
                href={pendingDeepLink}
                target="_blank"
                rel="noreferrer"
                className="focus-ring rounded-sm font-medium text-indigo-200 underline decoration-indigo-400/50 underline-offset-4 hover:text-white"
              >
                Open Telegram link
              </a>
              <button
                type="button"
                onClick={onRefresh}
                className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-[12px] font-medium text-indigo-200 hover:text-white"
              >
                <RefreshCw
                  aria-hidden="true"
                  size={12}
                  strokeWidth={2}
                  className={isFetching ? 'animate-spin' : undefined}
                />
                Refresh status
              </button>
            </div>
          </div>
        ) : null}
      </div>
    );
  },
);
