import { apiRequest } from '@/shared/lib/api-client';
import {
  telegramLinkTokenSchema,
  telegramStatusSchema,
  type TelegramLinkToken,
  type TelegramStatus,
} from './schemas';

export async function fetchTelegramStatus(
  signal?: AbortSignal,
): Promise<TelegramStatus> {
  const data = await apiRequest<unknown>('/telegram/status', { signal });
  return telegramStatusSchema.parse(data);
}

export async function createTelegramLinkToken(): Promise<TelegramLinkToken> {
  const data = await apiRequest<unknown>('/telegram/link-token', {
    method: 'POST',
  });
  return telegramLinkTokenSchema.parse(data);
}

export async function updateTelegramNotifications(
  enabled: boolean,
): Promise<TelegramStatus> {
  const data = await apiRequest<unknown>('/telegram/notifications', {
    method: 'PATCH',
    body: { enabled },
  });
  return telegramStatusSchema.parse(data);
}

export async function unlinkTelegram(): Promise<void> {
  await apiRequest<void>('/telegram/link', { method: 'DELETE' });
}

export async function sendTelegramTestMessage(): Promise<void> {
  await apiRequest<void>('/telegram/test', { method: 'POST' });
}
