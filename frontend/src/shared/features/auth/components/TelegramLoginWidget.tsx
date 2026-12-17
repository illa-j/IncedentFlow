'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { telegramAuthPayloadSchema } from '../schemas';
import type { TelegramAuthPayload } from '../schemas';
import { cx } from '@/shared/lib/cx';
import { PROVIDER_BUTTON_CLASSES } from './formStyles';

interface TelegramLoginWidgetProps {
  readonly botUsername: string;
  readonly onAuth: (payload: TelegramAuthPayload) => void;
  readonly onError: (message: string) => void;
}

type LoadState = 'loading' | 'ready' | 'error';

export function TelegramLoginWidget({
  botUsername,
  onAuth,
  onError,
}: TelegramLoginWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef({ onAuth, onError });
  const [state, setState] = useState<LoadState>('loading');
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9]/g, '') || 'callback';
  const callbackName = `__incidentflowTelegramAuth_${safeId}`;

  useEffect(() => {
    callbackRef.current = { onAuth, onError };
  }, [onAuth, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setState('loading');
    const telegramWindow = window as unknown as Record<
      string,
      ((user: unknown) => void) | undefined
    >;
    telegramWindow[callbackName] = (user: unknown) => {
      const parsed = telegramAuthPayloadSchema.safeParse(user);
      if (!parsed.success) {
        callbackRef.current.onError(
          'Telegram returned invalid sign-in data. Please try again.',
        );
        return;
      }
      callbackRef.current.onAuth(parsed.data);
    };

    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.async = true;
    script.setAttribute('data-telegram-login', botUsername);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '10');
    script.setAttribute('data-userpic', 'false');
    script.setAttribute('data-onauth', `${callbackName}(user)`);

    const ensureIframeTitle = () => {
      const iframe = container.querySelector('iframe');
      if (iframe && !iframe.hasAttribute('title')) {
        iframe.setAttribute('title', 'Continue with Telegram');
      }
    };

    const handleLoad = () => {
      ensureIframeTitle();
      setState('ready');
    };
    const handleError = () => {
      setState('error');
      callbackRef.current.onError(
        'Unable to load Telegram sign-in. Please try again.',
      );
    };

    const observer = new MutationObserver(ensureIframeTitle);
    observer.observe(container, { childList: true, subtree: true });
    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    container.replaceChildren(script);

    return () => {
      observer.disconnect();
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
      delete telegramWindow[callbackName];
      container.replaceChildren();
    };
  }, [botUsername, callbackName]);

  return (
    <div className="relative min-h-11 w-full">
      <div
        ref={containerRef}
        className={cx(
          'flex min-h-11 w-full justify-center',
          state !== 'ready' && 'invisible',
        )}
      />

      {state === 'loading' ? (
        <div
          aria-hidden="true"
          className={cx(
            PROVIDER_BUTTON_CLASSES,
            'pointer-events-none absolute inset-0 border-solid text-zinc-400',
          )}
        >
          <Loader2
            aria-hidden="true"
            size={15}
            strokeWidth={2}
            className="animate-spin"
          />
          Loading Telegram sign-in…
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl border border-zinc-800 bg-[#0b0b0e] px-4 text-center text-[12px] leading-4 text-rose-300">
          Telegram sign-in unavailable.
        </div>
      ) : null}
    </div>
  );
}
