export interface ApiFieldError {
  readonly field: string;
  readonly message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Readonly<Record<string, string>>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

const API_BASE_PATH = '/api';
const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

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

function parseFieldErrors(body: unknown): ApiFieldError[] {
  if (!isRecord(body) || !Array.isArray(body.errors)) return [];
  const result: ApiFieldError[] = [];
  for (const item of body.errors) {
    if (
      isRecord(item) &&
      typeof item.field === 'string' &&
      typeof item.message === 'string'
    ) {
      result.push({ field: item.field, message: item.message });
    }
  }
  return result;
}

function detailMessage(detail: unknown): string | null {
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail)) {
    for (const item of detail) {
      if (isRecord(item) && typeof item.msg === 'string' && item.msg.trim()) {
        return item.msg.trim();
      }
    }
  }
  return null;
}

function statusMessage(status: number): string {
  if (status === 400) {
    return 'The request could not be processed. Check the entered values and try again.';
  }
  if (status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return 'The requested resource was not found.';
  }
  if (status === 409) {
    return 'The request conflicts with the current state. Refresh and try again.';
  }
  if (status === 413) {
    return 'The request is too large.';
  }
  if (status === 422) {
    return 'Please check the highlighted fields and try again.';
  }
  if (status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (status >= 500) {
    return 'The server is temporarily unavailable. Please try again shortly.';
  }
  return 'Request failed. Please try again.';
}

function friendlyPlainText(rawText: string): string | null {
  const text = rawText.trim();
  if (!text || text.length > 500) return null;
  if (/^<(?:!doctype|html)\b/i.test(text)) return null;
  const lowered = text.toLowerCase();
  if (lowered.includes('suspicious activity')) {
    return 'The request was blocked by security filtering. Check the URL and avoid local or private network addresses.';
  }
  if (lowered.includes('ip has been banned')) {
    return 'Too many suspicious requests. Please wait a moment and try again.';
  }
  if (
    [
      'bad request',
      'unauthorized',
      'forbidden',
      'not found',
      'unprocessable entity',
      'internal server error',
      'bad gateway',
      'service unavailable',
    ].includes(lowered)
  ) {
    return null;
  }
  return text;
}

async function readErrorBody(
  response: Response,
): Promise<{ message: string; fieldErrors: Record<string, string> }> {
  let body: unknown = null;
  let rawText = '';

  if (typeof response.text === 'function') {
    try {
      rawText = await response.text();
    } catch {
      rawText = '';
    }
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch {
        body = null;
      }
    }
  }

  if (body === null && rawText === '' && typeof response.json === 'function') {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  const fieldErrors = Object.fromEntries(
    parseFieldErrors(body).map((error) => [error.field, error.message]),
  );

  if (isRecord(body)) {
    const detail =
      detailMessage(body.detail) ??
      detailMessage(body.message) ??
      detailMessage(body.error);
    if (detail) {
      return { message: detail, fieldErrors };
    }
  }

  const plainTextMessage = friendlyPlainText(rawText);
  if (plainTextMessage) {
    return { message: plainTextMessage, fieldErrors };
  }

  return { message: statusMessage(response.status), fieldErrors };
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers = new Headers();
  const hasBody = options.body !== undefined;
  if (hasBody) {
    headers.set('Content-Type', 'application/json');
  }
  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_PATH}${path}`, {
      method,
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      credentials: 'include',
      cache: 'no-store',
      signal: options.signal,
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'AbortError'
    ) {
      throw error;
    }
    throw new ApiError('Unable to reach the server. Please try again.', 0);
  }

  if (!response.ok) {
    const error = await readErrorBody(response);
    throw new ApiError(error.message, response.status, error.fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('The server returned an invalid response.', 500);
  }
}
