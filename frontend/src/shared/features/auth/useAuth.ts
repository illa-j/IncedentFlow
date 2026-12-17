'use client';

import { useCallback, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AuthApiError,
  fetchAuthConfig,
  fetchCurrentUser,
  hasAuthHint,
  loginWithGoogle as requestGoogleLogin,
  loginWithTelegram as requestTelegramLogin,
  logout as requestLogout,
} from './api';
import type { AuthConfig, TelegramAuthPayload, UserProfile } from './schemas';

export type AuthProvider = 'google' | 'telegram';
export type AuthPhase = 'loading' | 'ready';

export interface AuthController {
  readonly phase: AuthPhase;
  readonly config: AuthConfig | null;
  readonly user: UserProfile | null;
  readonly error: string | null;
  readonly pendingProvider: AuthProvider | null;
  readonly logoutPending: boolean;
  readonly signInWithGoogle: (credential: string) => void;
  readonly signInWithTelegram: (payload: TelegramAuthPayload) => void;
  readonly signOut: () => Promise<void>;
  readonly reportError: (message: string) => void;
  readonly retry: () => void;
}

type SignInVariables =
  | { readonly provider: 'google'; readonly credential: string }
  | { readonly provider: 'telegram'; readonly payload: TelegramAuthPayload };

const authKeys = {
  all: ['auth'] as const,
  config: () => [...authKeys.all, 'config'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

function getErrorMessage(error: unknown): string {
  if (error instanceof AuthApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

export function useAuth(): AuthController {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const signInPendingRef = useRef(false);
  const logoutPendingRef = useRef(false);

  const configQuery = useQuery({
    queryKey: authKeys.config(),
    queryFn: fetchAuthConfig,
    retry: false,
  });

  const userQuery = useQuery({
    queryKey: authKeys.me(),
    queryFn: async (): Promise<UserProfile | null> => {
      if (!hasAuthHint()) return null;
      return fetchCurrentUser();
    },
    retry: false,
  });

  const signInMutation = useMutation({
    mutationFn: (variables: SignInVariables): Promise<UserProfile> => {
      if (variables.provider === 'google') {
        return requestGoogleLogin(variables.credential);
      }
      return requestTelegramLogin(variables.payload);
    },
    onSuccess: (profile) => {
      setError(null);
      queryClient.setQueryData(authKeys.me(), profile);
    },
    onError: (signInError: unknown) => {
      setError(getErrorMessage(signInError));
    },
    onSettled: () => {
      signInPendingRef.current = false;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: requestLogout,
    onSuccess: () => {
      setError(null);
      queryClient.setQueryData(authKeys.me(), null);
    },
    onError: (signOutError: unknown) => {
      setError(getErrorMessage(signOutError));
    },
    onSettled: () => {
      logoutPendingRef.current = false;
    },
  });

  const signInWithGoogle = useCallback(
    (credential: string) => {
      if (signInPendingRef.current) return;
      signInPendingRef.current = true;
      setError(null);
      signInMutation.mutate({ provider: 'google', credential });
    },
    [signInMutation],
  );

  const signInWithTelegram = useCallback(
    (payload: TelegramAuthPayload) => {
      if (signInPendingRef.current) return;
      signInPendingRef.current = true;
      setError(null);
      signInMutation.mutate({ provider: 'telegram', payload });
    },
    [signInMutation],
  );

  const signOut = useCallback(async (): Promise<void> => {
    if (logoutPendingRef.current) return;
    logoutPendingRef.current = true;
    setError(null);
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // The mutation's onError callback stores the message for the UI.
    }
  }, [logoutMutation]);

  const reportError = useCallback((message: string) => {
    setError(message);
  }, []);

  const retry = useCallback(() => {
    setError(null);
    void Promise.all([configQuery.refetch(), userQuery.refetch()]);
  }, [configQuery, userQuery]);

  const queryError = configQuery.error ?? userQuery.error;
  const combinedError =
    error ?? (queryError ? getErrorMessage(queryError) : null);
  const phase: AuthPhase =
    configQuery.isPending || userQuery.isPending ? 'loading' : 'ready';
  const pendingProvider: AuthProvider | null = signInMutation.isPending
    ? (signInMutation.variables?.provider ?? null)
    : null;

  return {
    phase,
    config: configQuery.data ?? null,
    user: userQuery.data ?? null,
    error: combinedError,
    pendingProvider,
    logoutPending: logoutMutation.isPending,
    signInWithGoogle,
    signInWithTelegram,
    signOut,
    reportError,
    retry,
  };
}
