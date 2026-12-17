import { z } from 'zod';

export const authConfigSchema = z.object({
  google_enabled: z.boolean(),
  google_client_id: z.string().nullable(),
  telegram_enabled: z.boolean(),
  telegram_bot_username: z.string().nullable(),
});

export type AuthConfig = z.infer<typeof authConfigSchema>;

export const telegramAuthPayloadSchema = z.object({
  id: z.number().int().positive(),
  first_name: z.string().min(1).max(64),
  last_name: z.string().max(64).nullable().optional(),
  username: z
    .string()
    .min(5)
    .max(32)
    .regex(/^[A-Za-z0-9_]+$/)
    .nullable()
    .optional(),
  photo_url: z
    .string()
    .max(512)
    .regex(/^https:\/\/.+$/)
    .nullable()
    .optional(),
  auth_date: z.number().int().nonnegative(),
  hash: z.string().regex(/^[a-fA-F0-9]{64}$/),
});

export type TelegramAuthPayload = z.infer<typeof telegramAuthPayloadSchema>;

export const userProfileSchema = z.object({
  id: z.string().min(1),
  telegram_id: z.number().int().nullable().optional(),
  google_email: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  first_name: z.string().min(1),
  last_name: z.string().nullable().optional(),
  language_code: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
  is_blocked: z.boolean(),
  registered_at: z.string().nullable().optional(),
  last_active_at: z.string().nullable().optional(),
  has_telegram: z.boolean(),
  has_google: z.boolean(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export function getUserDisplayName(user: UserProfile): string {
  if (user.google_email) return user.google_email;
  if (user.username) return `@${user.username}`;
  const fullName = [user.first_name, user.last_name]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');
  return fullName || 'your account';
}
