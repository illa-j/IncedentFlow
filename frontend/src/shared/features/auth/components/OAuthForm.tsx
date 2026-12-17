'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { getUserDisplayName } from '../schemas';
import { useAuth } from '../useAuth';
import { cx } from '@/shared/lib/cx';
import { GoogleLoginButton } from './GoogleLoginButton';
import { TelegramLoginWidget } from './TelegramLoginWidget';
import {
  AUTH_CARD_CLASSES,
  CARD_FOOTER_LINK_CLASSES,
  DESCRIPTION_CLASSES,
  ERROR_TEXT_CLASSES,
  KICKER_BASE_CLASSES,
  SECONDARY_BUTTON_CLASSES,
  SUBMIT_BUTTON_CLASSES,
  TITLE_CLASSES,
  providerButtonClasses,
} from './formStyles';

export type OAuthFormMode = 'signin' | 'signup';

interface OAuthFormProps {
  readonly mode: OAuthFormMode;
}

interface AuthCopy {
  readonly kicker: string;
  readonly title: string;
  readonly description: string;
  readonly successKicker: string;
  readonly successTitle: string;
  readonly footerPrompt: string;
  readonly footerLinkLabel: string;
  readonly footerHref: string;
}

const AUTH_COPY: Record<OAuthFormMode, AuthCopy> = {
  signin: {
    kicker: 'Sign in',
    title: 'Welcome back.',
    description:
      'Sign in to check your monitors, pick up incidents and update your Status Page.',
    successKicker: 'Signed in',
    successTitle: 'Welcome back.',
    footerPrompt: 'New to IncidentFlow?',
    footerLinkLabel: 'Start for free',
    footerHref: '/signup',
  },
  signup: {
    kicker: 'Start for free',
    title: 'Create your account.',
    description:
      'Start with 5 free monitors, Telegram alerts and a public Status Page. No credit card required.',
    successKicker: 'Signed in',
    successTitle: 'Welcome to IncidentFlow.',
    footerPrompt: 'Already have an account?',
    footerLinkLabel: 'Sign in',
    footerHref: '/login',
  },
};

function CardHeading({ copy }: { readonly copy: AuthCopy }) {
  return (
    <>
      <p className={cx(KICKER_BASE_CLASSES, 'text-indigo-300')}>
        {copy.kicker}
      </p>
      <h1 className={TITLE_CLASSES}>{copy.title}</h1>
      <p className={DESCRIPTION_CLASSES}>{copy.description}</p>
    </>
  );
}

function CardFooter({ copy }: { readonly copy: AuthCopy }) {
  return (
    <p className="mt-6 border-t border-zinc-800/70 pt-5 text-center text-[12.5px] text-zinc-400">
      {copy.footerPrompt}{' '}
      <Link href={copy.footerHref} className={CARD_FOOTER_LINK_CLASSES}>
        {copy.footerLinkLabel}
      </Link>
    </p>
  );
}

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.94H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.31a7.2 7.2 0 0 1 0-4.62V6.6H1.29a12 12 0 0 0 0 10.8l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

function TelegramMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      focusable="false"
    >
      <path
        fill="#2AABEE"
        d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.6 8.2-1.9 8.94c-.14.63-.52.78-1.05.49l-2.9-2.14-1.4 1.35c-.16.15-.28.28-.58.28l.2-2.94 5.36-4.84c.23-.2-.05-.32-.36-.12l-6.62 4.17-2.85-.89c-.62-.19-.63-.62.13-.92l11.14-4.3c.52-.19.97.13.8.92Z"
      />
    </svg>
  );
}

function ProviderUnavailable({
  provider,
}: {
  readonly provider: 'google' | 'telegram';
}) {
  const isGoogle = provider === 'google';
  const label = isGoogle ? 'Continue with Google' : 'Continue with Telegram';
  const descriptionId = `oauth-${provider}-unavailable`;

  return (
    <div>
      <button
        type="button"
        disabled
        aria-describedby={descriptionId}
        className={providerButtonClasses(true)}
      >
        {isGoogle ? <GoogleMark /> : <TelegramMark />}
        {label}
      </button>
      <p
        id={descriptionId}
        className="mt-1.5 text-center text-[11.5px] leading-4 text-zinc-400"
      >
        {isGoogle
          ? 'Google sign-in is not configured on this server.'
          : 'Telegram sign-in is not configured on this server.'}
      </p>
    </div>
  );
}

function ErrorBanner({
  message,
  action,
}: {
  readonly message: string;
  readonly action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-3"
    >
      <div className={cx(ERROR_TEXT_CLASSES, 'mt-0')}>
        <CircleAlert
          aria-hidden="true"
          size={14}
          strokeWidth={2}
          className="mt-0.5 shrink-0"
        />
        <div>
          <p>{message}</p>
          {action}
        </div>
      </div>
    </div>
  );
}

export function OAuthForm({ mode }: OAuthFormProps) {
  const {
    phase,
    config,
    user,
    error,
    pendingProvider,
    logoutPending,
    signInWithGoogle,
    signInWithTelegram,
    signOut,
    reportError,
    retry,
  } = useAuth();
  const successRef = useRef<HTMLDivElement>(null);
  const copy = AUTH_COPY[mode];
  const isAuthenticated = user !== null;

  useEffect(() => {
    if (isAuthenticated) {
      successRef.current?.focus();
    }
  }, [isAuthenticated]);

  if (phase === 'loading') {
    return (
      <div className={AUTH_CARD_CLASSES}>
        <CardHeading copy={copy} />
        <div
          role="status"
          aria-live="polite"
          className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-4 py-3 text-[12.5px] text-zinc-400"
        >
          <Loader2
            aria-hidden="true"
            size={15}
            strokeWidth={2}
            className="animate-spin"
          />
          Loading sign-in options…
        </div>
        <CardFooter copy={copy} />
      </div>
    );
  }

  if (user) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className={cx(AUTH_CARD_CLASSES, 'outline-none')}
      >
        <span
          aria-hidden="true"
          className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
        >
          <CheckCircle2 size={20} strokeWidth={1.8} />
        </span>
        <p className={cx(KICKER_BASE_CLASSES, 'mt-5 text-emerald-300')}>
          {copy.successKicker}
        </p>
        <h1 className={TITLE_CLASSES}>{copy.successTitle}</h1>
        <p className={DESCRIPTION_CLASSES}>
          You&apos;re signed in as{' '}
          <span className="break-all font-medium text-zinc-200">
            {getUserDisplayName(user)}
          </span>
          .
        </p>

        {error ? <ErrorBanner message={error} /> : null}

        <div className="mt-7 flex flex-col gap-2.5">
          <Link href="/console" className={SUBMIT_BUTTON_CLASSES}>
            Open console
            <ArrowRight
              aria-hidden="true"
              size={15}
              strokeWidth={2}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={logoutPending}
            className={SECONDARY_BUTTON_CLASSES}
          >
            {logoutPending ? (
              <>
                <Loader2
                  aria-hidden="true"
                  size={15}
                  strokeWidth={2}
                  className="animate-spin"
                />
                Signing out…
              </>
            ) : (
              'Sign out'
            )}
          </button>
        </div>
      </div>
    );
  }

  const googleClientId =
    config?.google_enabled && config.google_client_id
      ? config.google_client_id.trim()
      : '';
  const telegramBotUsername =
    config?.telegram_enabled && config.telegram_bot_username
      ? config.telegram_bot_username.trim()
      : '';

  return (
    <div className={AUTH_CARD_CLASSES}>
      <CardHeading copy={copy} />

      {config ? (
        <div className="relative mt-7">
          <div
            aria-busy={pendingProvider ? true : undefined}
            className={cx(
              'space-y-4',
              pendingProvider && 'pointer-events-none opacity-60',
            )}
          >
            {googleClientId ? (
              <GoogleLoginButton
                clientId={googleClientId}
                onCredential={signInWithGoogle}
              />
            ) : (
              <ProviderUnavailable provider="google" />
            )}

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-zinc-800/80" />
              <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                or
              </span>
              <span className="h-px flex-1 bg-zinc-800/80" />
            </div>

            {telegramBotUsername ? (
              <TelegramLoginWidget
                botUsername={telegramBotUsername}
                onAuth={signInWithTelegram}
                onError={reportError}
              />
            ) : (
              <ProviderUnavailable provider="telegram" />
            )}
          </div>

          {pendingProvider ? (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 flex items-center justify-center gap-2 text-[12px] leading-5 text-zinc-400"
            >
              <Loader2
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="animate-spin"
              />
              Completing sign-in with{' '}
              {pendingProvider === 'google' ? 'Google' : 'Telegram'}…
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <ErrorBanner
          message={error}
          action={
            !config ? (
              <button
                type="button"
                onClick={retry}
                className="focus-ring mt-2 inline-flex items-center gap-1.5 rounded-sm text-[12px] font-medium text-indigo-300 transition-colors hover:text-indigo-200"
              >
                <RefreshCw aria-hidden="true" size={12} strokeWidth={2} />
                Try again
              </button>
            ) : undefined
          }
        />
      ) : null}

      <CardFooter copy={copy} />
    </div>
  );
}
