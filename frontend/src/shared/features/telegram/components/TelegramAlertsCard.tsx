'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import {
  useCreateTelegramLinkToken,
  useSendTelegramTestMessage,
  useTelegramStatus,
  useUnlinkTelegram,
  useUpdateTelegramNotifications,
} from '../hooks';
import { TelegramConnectedPanel } from './TelegramConnectedPanel';
import { TelegramDisconnectedPanel } from './TelegramDisconnectedPanel';

function readableError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export function TelegramAlertsCard() {
  const statusQuery = useTelegramStatus();
  const { refetch } = statusQuery;
  const linkTokenMutation = useCreateTelegramLinkToken();
  const notificationsMutation = useUpdateTelegramNotifications();
  const unlinkMutation = useUnlinkTelegram();
  const testMutation = useSendTelegramTestMessage();
  const { mutate: createLinkToken } = linkTokenMutation;
  const { mutate: updateNotifications } = notificationsMutation;
  const { mutate: unlinkTelegram } = unlinkMutation;
  const { mutate: sendTestMessage } = testMutation;

  const [pendingDeepLink, setPendingDeepLink] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const status = statusQuery.data;
  const linked = status?.linked ?? false;
  const waitingForStart = pendingDeepLink !== null && !linked;

  useEffect(() => {
    if (!waitingForStart) return;
    const handleFocus = () => {
      void refetch();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refetch, waitingForStart]);

  const mutationError =
    linkTokenMutation.error ??
    notificationsMutation.error ??
    unlinkMutation.error ??
    testMutation.error;

  const handleConnect = useCallback(() => {
    setNotice(null);
    createLinkToken(undefined, {
      onSuccess: (data) => {
        setPendingDeepLink(data.deep_link);
        window.open(data.deep_link, '_blank', 'noopener,noreferrer');
      },
    });
  }, [createLinkToken]);

  const handleToggleNotifications = useCallback(() => {
    if (!status) return;
    const nextEnabled = !status.notifications_enabled;
    setNotice(null);
    updateNotifications(nextEnabled, {
      onSuccess: () => {
        setNotice(
          nextEnabled
            ? 'Telegram alerts are active again.'
            : 'Telegram alerts are paused.',
        );
      },
    });
  }, [status, updateNotifications]);

  const handleSendTest = useCallback(() => {
    setNotice(null);
    sendTestMessage(undefined, {
      onSuccess: () => {
        setNotice('Test message sent to Telegram.');
      },
    });
  }, [sendTestMessage]);

  const handleUnlink = useCallback(() => {
    setNotice(null);
    unlinkTelegram(undefined, {
      onSuccess: () => {
        setPendingDeepLink(null);
        setNotice('Telegram disconnected from IncidentFlow.');
      },
    });
  }, [unlinkTelegram]);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return (
    <section
      aria-labelledby="telegram-alerts-heading"
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300"
          >
            <Bell size={18} strokeWidth={1.8} />
          </span>
          <div>
            <h2
              id="telegram-alerts-heading"
              className="text-[17px] font-semibold tracking-[-0.02em] text-zinc-50"
            >
              Telegram alerts
            </h2>
            <p className="mt-1 max-w-xl text-[13px] leading-6 text-zinc-400">
              Receive incident alerts in Telegram and acknowledge or resolve
              them with inline buttons. The bot also answers /status, /monitors
              and /incidents.
            </p>
          </div>
        </div>
        {status ? (
          <Badge tone={linked ? 'success' : 'neutral'}>
            {linked ? 'Connected' : 'Not connected'}
          </Badge>
        ) : null}
      </div>

      <div className="mt-6">
        {statusQuery.isPending ? (
          <div role="status" aria-live="polite" className="space-y-3">
            <span className="sr-only">Loading Telegram settings…</span>
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-40" />
          </div>
        ) : statusQuery.isError ? (
          <ErrorState
            title="Couldn't load Telegram settings"
            message={readableError(
              statusQuery.error,
              'Unable to load Telegram settings. Please try again.',
            )}
            onRetry={() => void statusQuery.refetch()}
          />
        ) : status ? (
          <div aria-busy={statusQuery.isFetching || undefined}>
            {linked ? (
              <TelegramConnectedPanel
                status={status}
                notificationsPending={notificationsMutation.isPending}
                testPending={testMutation.isPending}
                unlinkPending={unlinkMutation.isPending}
                onToggleNotifications={handleToggleNotifications}
                onSendTest={handleSendTest}
                onUnlink={handleUnlink}
              />
            ) : (
              <TelegramDisconnectedPanel
                status={status}
                linkPending={linkTokenMutation.isPending}
                waitingForStart={waitingForStart}
                pendingDeepLink={pendingDeepLink}
                isFetching={statusQuery.isFetching}
                onConnect={handleConnect}
                onRefresh={handleRefresh}
              />
            )}

            {notice ? (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 flex items-center gap-2 text-[12.5px] text-emerald-300"
              >
                <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2} />
                {notice}
              </p>
            ) : null}

            {mutationError ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-[12.5px] leading-5 text-rose-200"
              >
                {readableError(
                  mutationError,
                  'Telegram request failed. Please try again.',
                )}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
