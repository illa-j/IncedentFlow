import { chromium } from 'playwright-core';
import { createHash, createHmac } from 'node:crypto';
import path from 'node:path';

const BASE_URL = (process.env.BASE_URL ?? 'http://127.0.0.1:3000').replace(
  /\/+$/,
  '',
);

const browser = await chromium.launch({
  executablePath: '/usr/sbin/google-chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
  ],
});

const results = [];

async function audit(label, viewport, options = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  if (options.cookies?.length) {
    await context.addCookies(
      options.cookies.map((cookie) => ({
        name: cookie.name,
        value: cookie.value,
        url: `${BASE_URL}/`,
      })),
    );
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(BASE_URL + (options.path ?? '/'), {
    waitUntil: 'networkidle',
  });
  await page.waitForTimeout(options.wait ?? 900);

  // Walk the whole landing page so every scroll-revealed section is visible
  // before axe evaluates contrast and semantics.
  const viewportHeight = viewport.height;
  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  for (let y = 0; y <= pageHeight; y += Math.round(viewportHeight * 0.7)) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' }),
      y,
    );
    await page.waitForTimeout(110);
  }
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(250);

  if (options.openMenu) {
    await page.locator('button[aria-controls="mobile-navigation"]').click();
    await page.waitForTimeout(300);
  }

  await page.addScriptTag({
    path: path.resolve('node_modules/axe-core/axe.min.js'),
  });
  const axe = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: [
          'wcag2a',
          'wcag2aa',
          'wcag21a',
          'wcag21aa',
          'wcag22aa',
          'best-practice',
        ],
      },
    });
  });

  const violations = axe.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => ({
      target: n.target,
      summary: n.failureSummary,
    })),
  }));
  const incomplete = axe.incomplete.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target),
  }));

  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));

  results.push({ label, viewport, violations, incomplete, errors, layout });
  await context.close();
}

function updateCookies(jar, response) {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
  for (const setCookie of setCookies) {
    const [pair, ...attributes] = setCookie.split(';');
    const [name, ...rest] = pair.split('=');
    if (!name) continue;
    const value = rest.join('=');
    const expired = attributes.some((attribute) => {
      const normalized = attribute.trim().toLowerCase();
      return (
        normalized === 'max-age=0' ||
        normalized.startsWith('max-age=-') ||
        normalized === 'expires=thu, 01 jan 1970 00:00:00 gmt'
      );
    });
    const index = jar.findIndex((cookie) => cookie.name === name.trim());
    if (expired) {
      if (index >= 0) jar.splice(index, 1);
      continue;
    }
    const entry = { name: name.trim(), value };
    if (index >= 0) jar[index] = entry;
    else jar.push(entry);
  }
}

async function apiRequest(path, options = {}, cookies = []) {
  const method = options.method ?? 'GET';
  const headers = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (cookies.length > 0) {
    headers.Cookie = cookies
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join('; ');
  }
  if (method !== 'GET') {
    const csrf = cookies.find((cookie) => cookie.name === 'csrf_token');
    if (csrf) headers['X-CSRF-Token'] = csrf.value;
  }
  const response = await fetch(`${BASE_URL}/api${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  updateCookies(options.cookies ?? cookies, response);
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `API ${method} /api${path} failed with ${response.status}: ${text.slice(0, 200)}`,
    );
  }
  if (response.status === 204) return null;
  return response.json();
}

function signedTelegramPayload(telegramId, botToken) {
  const data = {
    id: telegramId,
    first_name: 'QA',
    username: 'qa_axe_user',
    auth_date: Math.floor(Date.now() / 1000),
  };
  const checkString = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key]}`)
    .join('\n');
  const secret = createHash('sha256').update(botToken).digest();
  return {
    ...data,
    hash: createHmac('sha256', secret).update(checkString).digest('hex'),
  };
}

let fixtureUserId = null;
let fixtureCleanup = null;

async function runAuthenticatedConsoleAudits() {
  const botToken = process.env.QA_TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    console.error(
      'Skipping authenticated console audits: set QA_TELEGRAM_BOT_TOKEN to run them.',
    );
    return;
  }

  const telegramId = Number(process.env.QA_TELEGRAM_USER_ID ?? '990000111');
  const cookies = [];
  let fixtureCreated = false;
  fixtureCleanup = async () => {
    if (cookies.length === 0) return;
    try {
      await apiRequest('/users/me/', { method: 'DELETE', cookies }, cookies);
      if (fixtureCreated) {
        console.error('Authenticated QA fixture account cleaned up.');
      }
    } catch (error) {
      console.error(
        'Failed to clean up authenticated QA fixture account:',
        error instanceof Error ? error.message : error,
      );
    }
  };

  try {
    await apiRequest(
      '/users/login/',
      {
        method: 'POST',
        body: signedTelegramPayload(telegramId, botToken),
        cookies,
      },
      cookies,
    );
    const me = await apiRequest('/users/me/', { cookies }, cookies);
    fixtureUserId = me.id;

    // Ensure any leftover monitor from an interrupted run does not confuse
    // the empty-state audit: the account is deleted in finally below.
    const monitor = await apiRequest(
      '/monitors',
      {
        method: 'POST',
        body: {
          name: 'QA Audit Monitor',
          url: 'https://1.1.1.1/',
          interval_seconds: 60,
          timeout_seconds: 10,
          failure_threshold: 2,
        },
        cookies,
      },
      cookies,
    );
    fixtureCreated = true;

    const incident = await apiRequest(
      `/monitors/${monitor.id}/incidents`,
      {
        method: 'POST',
        body: {
          title: 'QA Audit Incident',
          severity: 'minor',
          message: 'Fixture for automated accessibility audit.',
        },
        cookies,
      },
      cookies,
    );

    const statusSlug = `qa-status-${Date.now().toString(36)}`;
    const statusPage = await apiRequest(
      '/status-pages',
      {
        method: 'POST',
        body: {
          title: 'QA Status Page',
          slug: statusSlug,
          description: 'Fixture for automated accessibility audit.',
          is_public: true,
        },
        cookies,
      },
      cookies,
    );
    await apiRequest(
      `/status-pages/${statusPage.id}/monitors`,
      {
        method: 'POST',
        body: { monitor_id: monitor.id },
        cookies,
      },
      cookies,
    );

    await audit(
      'console-1440',
      { width: 1440, height: 1000 },
      { path: '/console', cookies },
    );
    await audit(
      'console-390',
      { width: 390, height: 844 },
      { path: '/console', cookies },
    );
    await audit(
      'monitor-detail-1440',
      { width: 1440, height: 1000 },
      { path: `/console/monitors/${monitor.id}`, cookies },
    );
    await audit(
      'monitor-detail-390',
      { width: 390, height: 844 },
      { path: `/console/monitors/${monitor.id}`, cookies },
    );
    await audit(
      'incidents-1440',
      { width: 1440, height: 1000 },
      { path: '/console/incidents', cookies },
    );
    await audit(
      'incidents-390',
      { width: 390, height: 844 },
      { path: '/console/incidents', cookies },
    );
    await audit(
      'incident-detail-1440',
      { width: 1440, height: 1000 },
      { path: `/console/incidents/${incident.id}`, cookies },
    );
    await audit(
      'incident-detail-390',
      { width: 390, height: 844 },
      { path: `/console/incidents/${incident.id}`, cookies },
    );
    await audit(
      'settings-1440',
      { width: 1440, height: 1000 },
      { path: '/console/settings', cookies },
    );
    await audit(
      'settings-390',
      { width: 390, height: 844 },
      { path: '/console/settings', cookies },
    );
    await audit(
      'billing-1440',
      { width: 1440, height: 1000 },
      { path: '/console/billing', cookies },
    );
    await audit(
      'billing-390',
      { width: 390, height: 844 },
      { path: '/console/billing', cookies },
    );
    await audit(
      'status-pages-1440',
      { width: 1440, height: 1000 },
      { path: '/console/status-pages', cookies },
    );
    await audit(
      'status-pages-390',
      { width: 390, height: 844 },
      { path: '/console/status-pages', cookies },
    );
    await audit(
      'status-page-detail-1440',
      { width: 1440, height: 1000 },
      { path: `/console/status-pages/${statusPage.id}`, cookies },
    );
    await audit(
      'status-page-detail-390',
      { width: 390, height: 844 },
      { path: `/console/status-pages/${statusPage.id}`, cookies },
    );
    await audit(
      'public-status-1440',
      { width: 1440, height: 1000 },
      { path: `/status/${statusSlug}` },
    );
    await audit(
      'public-status-390',
      { width: 390, height: 844 },
      { path: `/status/${statusSlug}` },
    );
  } finally {
    // The fixture account stays alive for the admin user-detail audit and is
    // deleted by the top-level finally after every audit has finished.
  }
}

async function runAdminAudits() {
  const username = process.env.QA_ADMIN_USERNAME?.trim();
  const password = process.env.QA_ADMIN_PASSWORD;
  if (!username || !password) {
    console.error(
      'Skipping admin audits: set QA_ADMIN_USERNAME and QA_ADMIN_PASSWORD to run them.',
    );
    return;
  }

  const cookies = [];
  await apiRequest(
    '/admin/login/',
    { method: 'POST', body: { username, password }, cookies },
    cookies,
  );
  await audit(
    'admin-login-1440',
    { width: 1440, height: 1000 },
    {
      path: '/admin/login',
    },
  );
  await audit(
    'admin-login-390',
    { width: 390, height: 844 },
    {
      path: '/admin/login',
    },
  );
  const adminPages = [
    ['admin-overview', '/admin'],
    ['admin-users', '/admin/users'],
    ['admin-payments', '/admin/payments'],
    ['admin-audit', '/admin/audit'],
    ['admin-admins', '/admin/admins'],
    ['admin-system', '/admin/system'],
    ['admin-monitors', '/admin/monitors'],
    ['admin-incidents', '/admin/incidents'],
    ['admin-status-pages', '/admin/status-pages'],
  ];
  for (const [name, path] of adminPages) {
    await audit(
      `${name}-1440`,
      { width: 1440, height: 1000 },
      { path, cookies },
    );
    await audit(`${name}-390`, { width: 390, height: 844 }, { path, cookies });
  }
  if (fixtureUserId) {
    const userPath = `/admin/users/${fixtureUserId}`;
    await audit(
      'admin-user-detail-1440',
      { width: 1440, height: 1000 },
      { path: userPath, cookies },
    );
    await audit(
      'admin-user-detail-390',
      { width: 390, height: 844 },
      { path: userPath, cookies },
    );
  }
}

try {
  await audit('desktop-1440', { width: 1440, height: 1000 });
  await audit('laptop-1280', { width: 1280, height: 800 });
  await audit('tablet-1024', { width: 1024, height: 768 });
  await audit('tablet-768', { width: 768, height: 1024 });
  await audit('mobile-390', { width: 390, height: 844 });
  await audit(
    'mobile-menu-390',
    { width: 390, height: 844 },
    { openMenu: true },
  );
  await audit('mobile-320', { width: 320, height: 700 });
  await audit('login-1440', { width: 1440, height: 1000 }, { path: '/login' });
  await audit(
    'signup-1440',
    { width: 1440, height: 1000 },
    { path: '/signup?plan=pro' },
  );
  await audit('login-390', { width: 390, height: 844 }, { path: '/login' });
  await audit('signup-390', { width: 390, height: 844 }, { path: '/signup' });
  await audit(
    'not-found-1440',
    { width: 1440, height: 1000 },
    { path: '/missing-page' },
  );

  await runAuthenticatedConsoleAudits();
  await runAdminAudits();
} finally {
  if (fixtureCleanup) {
    await fixtureCleanup();
  }
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
}
