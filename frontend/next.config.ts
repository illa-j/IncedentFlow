import type { NextConfig } from 'next';

// Dev-only rewrite target for /api/* (Docker nginx proxies /api itself).
// Railway passes service variables as Docker build args, so the rewrite target
// is baked at build time; changing INTERNAL_API_URL requires a new build.
const internalApiUrl = (
  process.env.INTERNAL_API_URL ||
  (process.env.NODE_ENV === 'development'
    ? 'http://127.0.0.1:8000'
    : 'http://backend:8000')
).replace(/\/+$/, '');

// Keep in sync with infra/nginx/security-headers.conf. On Railway the Next.js
// standalone server is the public edge (there is no nginx), so it must emit
// these headers itself. Local nginx hides the upstream copies and sets its own.
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://accounts.google.com https://apis.google.com https://www.gstatic.com https://*.gstatic.com https://telegram.org https://*.telegram.org",
  "connect-src 'self' https://accounts.google.com https://www.googleapis.com https://*.gstatic.com https://telegram.org https://*.telegram.org https://t.me https://oauth.telegram.org",
  "frame-src 'self' https://accounts.google.com https://oauth.telegram.org https://t.me https://telegram.org https://*.telegram.org",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join('; ');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  // Standalone server bundle for the service-root Dockerfile (Compose/Railway).
  output: 'standalone',
  poweredByHeader: false,
  compress: false,
  reactStrictMode: true,
  // Keep the project free of auto-generated agent/upgrade markdown files.
  agentRules: false,
  // Emit source maps so production DevTools and Lighthouse can resolve chunks.
  productionBrowserSourceMaps: true,
  experimental: {
    agentUpgrade: false,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${internalApiUrl}/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        // API responses come from FastAPI and carry its own security headers.
        source: '/((?!api(?:/|$)).*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
