import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from './api-client';

afterEach(() => {
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('apiRequest', () => {
  it('sends credentials, JSON body and CSRF header for mutations', async () => {
    document.cookie = 'csrf_token=csrf-value; path=/';
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve({
        ok: true,
        status: 204,
        statusText: 'No Content',
        json: async () => null,
      } as Response);
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiRequest<void>('/monitors/m-1/check', {
      method: 'POST',
    });

    expect(result).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/monitors/m-1/check');
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    });
    const headers = init?.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('csrf-value');
  });

  it('maps backend validation errors into fieldErrors', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return Promise.resolve({
        ok: false,
        status: 422,
        statusText: 'Unprocessable Entity',
        json: async () => ({
          detail: 'URL target must be a public internet host.',
          errors: [
            {
              field: 'url',
              message: 'URL target must be a public internet host.',
            },
          ],
        }),
      } as Response);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiRequest('/monitors', {
        method: 'POST',
        body: { name: 'Local', url: 'http://127.0.0.1' },
      }),
    ).rejects.toMatchObject({
      status: 422,
      message: 'URL target must be a public internet host.',
      fieldErrors: { url: 'URL target must be a public internet host.' },
    });

    const error = await apiRequest('/monitors', {
      method: 'POST',
      body: {},
    }).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
  });

  it('parses JSON error bodies returned as text', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 422,
        statusText: '',
        text: async () =>
          JSON.stringify({
            detail: 'URL target must be a public internet host.',
            errors: [
              {
                field: 'url',
                message: 'URL target must be a public internet host.',
              },
            ],
          }),
      } as Response),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiRequest('/monitors', {
        method: 'POST',
        body: { name: 'Local', url: 'http://localhost' },
      }),
    ).rejects.toMatchObject({
      status: 422,
      message: 'URL target must be a public internet host.',
      fieldErrors: { url: 'URL target must be a public internet host.' },
    });
  });

  it('turns plain-text guard errors into a readable message', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 400,
        statusText: '',
        text: async () => 'Suspicious activity detected',
      } as Response),
    );
    vi.stubGlobal('fetch', fetchMock);

    const error = await apiRequest('/monitors', {
      method: 'POST',
      body: { name: 'Local', url: 'http://localhost' },
    }).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).message).toContain(
      'blocked by security filtering',
    );
    expect((error as ApiError).message).not.toContain('Request failed');
  });

  it('uses a friendly fallback when the error body is empty', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 503,
        statusText: '',
        text: async () => '',
      } as Response),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/monitors')).rejects.toMatchObject({
      status: 503,
      message:
        'The server is temporarily unavailable. Please try again shortly.',
    });
  });

  it('extracts the first message from a FastAPI detail array', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 422,
        statusText: 'Unprocessable Entity',
        text: async () =>
          JSON.stringify({
            detail: [
              {
                loc: ['body', 'url'],
                msg: 'Value error, invalid URL',
                type: 'value_error',
              },
            ],
          }),
      } as Response),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/monitors')).rejects.toMatchObject({
      status: 422,
      message: 'Value error, invalid URL',
    });
  });

  it('rethrows abort errors instead of wrapping them as network errors', async () => {
    const abortError = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(abortError)),
    );

    await expect(apiRequest('/monitors')).rejects.toBe(abortError);
  });
});
