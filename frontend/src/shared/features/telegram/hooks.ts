'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTelegramLinkToken,
  fetchTelegramStatus,
  sendTelegramTestMessage,
  unlinkTelegram,
  updateTelegramNotifications,
} from './api';

export const telegramKeys = {
  all: ['telegram'] as const,
  status: () => [...telegramKeys.all, 'status'] as const,
};

export function useTelegramStatus() {
  return useQuery({
    queryKey: telegramKeys.status(),
    queryFn: ({ signal }) => fetchTelegramStatus(signal),
  });
}

export function useCreateTelegramLinkToken() {
  return useMutation({
    mutationFn: () => createTelegramLinkToken(),
  });
}

export function useUpdateTelegramNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (enabled: boolean) => updateTelegramNotifications(enabled),
    onSuccess: (status) => {
      queryClient.setQueryData(telegramKeys.status(), status);
    },
  });
}

export function useUnlinkTelegram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => unlinkTelegram(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: telegramKeys.status() });
    },
  });
}

export function useSendTelegramTestMessage() {
  return useMutation({
    mutationFn: () => sendTelegramTestMessage(),
  });
}
