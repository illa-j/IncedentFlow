'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { cx } from '@/shared/lib/cx';
import { PROVIDER_BUTTON_CLASSES } from './formStyles';

interface GoogleLoginButtonProps {
  readonly clientId: string;
  readonly onCredential: (credential: string) => void;
}

type LoadState = 'loading' | 'ready' | 'error';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let googleScriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google sign-in is unavailable.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-incidentflow-google-gis="true"]',
    );
    let scriptElement: HTMLScriptElement | null = existing;

    const handleLoad = () => {
      if (window.google?.accounts?.id) {
        resolve();
      } else {
        googleScriptPromise = null;
        scriptElement?.remove();
        reject(new Error('Google sign-in is unavailable.'));
      }
    };

    const handleError = () => {
      googleScriptPromise = null;
      scriptElement?.remove();
      reject(new Error('Unable to load Google sign-in. Please try again.'));
    };

    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      if (existing.dataset.loaded === 'true') {
        googleScriptPromise = null;
        existing.remove();
        reject(new Error('Google sign-in is unavailable.'));
        return;
      }
      existing.addEventListener('load', handleLoad, { once: true });
      existing.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.incidentflowGoogleGis = 'true';
    scriptElement = script;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        handleLoad();
      },
      { once: true },
    );
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

export function GoogleLoginButton({
  clientId,
  onCredential,
}: GoogleLoginButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const credentialCallbackRef = useRef(onCredential);
  const [state, setState] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    credentialCallbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let lastWidth = 0;

    const initialize = async () => {
      try {
        await loadGoogleScript();
        if (cancelled) return;

        const googleId = window.google?.accounts?.id;
        if (!googleId) {
          throw new Error('Google sign-in is unavailable.');
        }

        googleId.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) {
              credentialCallbackRef.current(response.credential);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: 'popup',
        });

        const render = () => {
          if (cancelled) return;
          const measured = container.getBoundingClientRect().width;
          const width = Math.min(
            400,
            Math.max(200, Math.round(measured || 280)),
          );
          if (width === lastWidth) return;
          lastWidth = width;
          container.replaceChildren();
          try {
            googleId.renderButton(container, {
              type: 'standard',
              theme: 'filled_black',
              size: 'large',
              text: 'continue_with',
              shape: 'rectangular',
              logo_alignment: 'left',
              width,
            });
          } catch {
            setState('error');
            setErrorMessage('Unable to render Google sign-in. Please retry.');
          }
        };

        render();
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(render);
          resizeObserver.observe(container);
        }
        if (!cancelled) setState('ready');
      } catch (loadError: unknown) {
        if (cancelled) return;
        setState('error');
        setErrorMessage(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load Google sign-in. Please try again.',
        );
      }
    };

    void initialize();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      container.replaceChildren();
    };
  }, [clientId, attempt]);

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
          Loading Google sign-in…
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-4 text-center">
          <div className="flex items-center gap-2 text-[12px] leading-4 text-rose-300">
            <span>{errorMessage ?? 'Google sign-in unavailable.'}</span>
            <button
              type="button"
              onClick={() => {
                setState('loading');
                setErrorMessage(null);
                setAttempt((value) => value + 1);
              }}
              className="focus-ring inline-flex items-center gap-1 rounded-sm text-[11.5px] font-medium text-indigo-300 hover:text-indigo-200"
            >
              <RefreshCw aria-hidden="true" size={11} strokeWidth={2} />
              Retry
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
