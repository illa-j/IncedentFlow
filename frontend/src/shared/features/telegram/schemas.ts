import { z } from 'zod';

export const telegramStatusSchema = z.object({
  linked: z.boolean(),
  notifications_enabled: z.boolean(),
  telegram_username: z.string().nullable(),
  linked_at: z.string().nullable(),
  bot_username: z.string().nullable(),
});

export type TelegramStatus = z.infer<typeof telegramStatusSchema>;

export const telegramLinkTokenSchema = z.object({
  deep_link: z.string().url(),
  expires_at: z.string(),
});

export type TelegramLinkToken = z.infer<typeof telegramLinkTokenSchema>;
