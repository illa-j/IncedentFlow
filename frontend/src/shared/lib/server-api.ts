export const SESSION_COOKIE_NAME = 'cl_access_token';
export const ADMIN_SESSION_COOKIE_NAME = 'ad_access_token';

export function getInternalApiUrl(): string {
  return (process.env.INTERNAL_API_URL || 'http://127.0.0.1:8000').replace(
    /\/+$/,
    '',
  );
}
