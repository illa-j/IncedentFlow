import { describe, expect, it } from 'vitest';
import {
  authConfigSchema,
  getUserDisplayName,
  telegramAuthPayloadSchema,
  userProfileSchema,
  type UserProfile,
} from './schemas';

const validUser: UserProfile = {
  id: '0190f5d0-0000-7000-8000-000000000001',
  telegram_id: 123456789,
  google_email: null,
  username: 'tester_user',
  first_name: 'Tester',
  last_name: null,
  language_code: 'en',
  photo_url: null,
  is_blocked: false,
  registered_at: null,
  last_active_at: null,
  has_telegram: true,
  has_google: false,
};

describe('auth schemas', () => {
  it('parses public auth configuration', () => {
    const parsed = authConfigSchema.parse({
      google_enabled: true,
      google_client_id: 'client-id.apps.googleusercontent.com',
      telegram_enabled: true,
      telegram_bot_username: 'incidentflow_bot',
    });

    expect(parsed.google_enabled).toBe(true);
    expect(parsed.telegram_bot_username).toBe('incidentflow_bot');
  });

  it('accepts a signed Telegram widget payload', () => {
    const parsed = telegramAuthPayloadSchema.parse({
      id: 123456789,
      first_name: 'Tester',
      username: 'tester_user',
      auth_date: 1700000000,
      hash: 'a'.repeat(64),
    });

    expect(parsed.id).toBe(123456789);
    expect(parsed.hash).toHaveLength(64);
  });

  it('rejects Telegram payloads with an invalid hash', () => {
    const parsed = telegramAuthPayloadSchema.safeParse({
      id: 123456789,
      first_name: 'Tester',
      auth_date: 1700000000,
      hash: 'not-a-hash',
    });

    expect(parsed.success).toBe(false);
  });

  it('parses a user profile and derives a display name', () => {
    const parsed = userProfileSchema.parse({
      ...validUser,
      registered_at: '2026-12-17T10:00:00Z',
    });

    expect(parsed.has_telegram).toBe(true);
    expect(getUserDisplayName(parsed)).toBe('@tester_user');
    expect(
      getUserDisplayName({
        ...validUser,
        google_email: 'tester@example.com',
      }),
    ).toBe('tester@example.com');
  });
});
