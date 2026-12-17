import {
  authConfigSchema,
  telegramAuthPayloadSchema,
  userProfileSchema,
  type AuthConfig,
  type TelegramAuthPayload,
  type UserProfile,
} from './schemas';

export const API_BASE_PATH = '/api';

const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

export class AuthApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      const value = rest.join('=');
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      isRecord(body) &&
      typeof body.detail === 'string' &&
      body.detail.trim()
    ) {
      return body.detail;
    }
    if (isRecord(body) && Array.isArray(body.errors)) {
      const first = body.errors[0];
      if (isRecord(first) && typeof first.message === 'string') {
        return first.message;
      }
    }
  } catch {
    // Ignore non-JSON error responses.
  }
  return response.statusText
    ? `${response.statusText} (${response.status})`
    : `Request failed (${response.status}).`;
}

async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (init.method ?? 'GET').toUpperCase();
  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_PATH}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError('Unable to reach the server. Please try again.', 0);
  }

  if (!response.ok) {
    throw new AuthApiError(await readErrorMessage(response), response.status);
  }

  return response;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new AuthApiError('The server returned an invalid response.', 500);
  }
}

export function hasAuthHint(): boolean {
  return readCookie('cl_auth_hint') === '1';
}

export async function fetchAuthConfig(): Promise<AuthConfig> {
  const response = await apiFetch('/config');
  const parsed = authConfigSchema.safeParse(await readJson(response));
  if (!parsed.success) {
    throw new AuthApiError('Authentication configuration is invalid.', 500);
  }
  return parsed.data;
}

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  try {
    const response = await apiFetch('/users/me/');
    const parsed = userProfileSchema.safeParse(await readJson(response));
    if (!parsed.success) {
      throw new AuthApiError(
        'The server returned an invalid user profile.',
        500,
      );
    }
    return parsed.data;
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

async function requireCurrentUser(): Promise<UserProfile> {
  const user = await fetchCurrentUser();
  if (!user) {
    throw new AuthApiError(
      'Sign-in succeeded but the session could not be loaded.',
      500,
    );
  }
  return user;
}

export async function loginWithGoogle(
  credential: string,
): Promise<UserProfile> {
  const token = credential.trim();
  if (!token) {
    throw new AuthApiError('Google did not return a sign-in credential.', 400);
  }
  await apiFetch('/users/login/google/', {
    method: 'POST',
    body: JSON.stringify({ credential: token }),
  });
  return requireCurrentUser();
}

export async function loginWithTelegram(
  payload: TelegramAuthPayload,
): Promise<UserProfile> {
  const parsed = telegramAuthPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AuthApiError(
      'Telegram returned invalid sign-in data. Please try again.',
      400,
    );
  }
  await apiFetch('/users/login/', {
    method: 'POST',
    body: JSON.stringify(parsed.data),
  });
  return requireCurrentUser();
}

export async function logout(): Promise<void> {
  await apiFetch('/users/logout/', { method: 'POST' });
}
