import { chromium } from 'playwright-core';
import { createHash, createHmac } from 'node:crypto';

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

const checks = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
  checks.push(message);
}

async function gotoReady(page, path) {
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('load');
  await page.waitForTimeout(400);
}

async function activeInfo(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) {
      return {
        tag: '',
        id: '',
        text: '',
        ariaLabel: '',
        className: '',
        insideDialog: false,
      };
    }
    return {
      tag: element.tagName,
      id: element.id,
      text: (element.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120),
      ariaLabel: element.getAttribute('aria-label') ?? '',
      className: element.className,
      insideDialog: element.closest('[role="dialog"]') !== null,
    };
  });
}

async function pressTabTo(
  page,
  predicate,
  { shift = false, max = 160, label } = {},
) {
  for (let index = 0; index < max; index += 1) {
    await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
    const info = await activeInfo(page);
    if (predicate(info)) return info;
  }
  throw new Error(`Could not reach ${label ?? 'target'} with the keyboard`);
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
    first_name: 'Keyboard',
    username: 'qa_keyboard_user',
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

async function runLandingChecks() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await gotoReady(page, '/');

  await page.keyboard.press('Tab');
  let info = await activeInfo(page);
  assert(
    info.className.includes('skip-link'),
    'First Tab reaches the skip link',
  );
  assert(
    await page.locator('.skip-link').isVisible(),
    'Skip link becomes visible on focus',
  );
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  info = await activeInfo(page);
  assert(info.id === 'main-content', 'Skip link moves focus to main content');

  await pressTabTo(page, (item) => item.id === 'faq-trigger-0', {
    label: 'first FAQ trigger',
  });
  const initialExpanded = await page
    .locator('#faq-trigger-0')
    .getAttribute('aria-expanded');
  await page.keyboard.press('Enter');
  const afterEnter = await page
    .locator('#faq-trigger-0')
    .getAttribute('aria-expanded');
  assert(afterEnter !== initialExpanded, 'FAQ accordion toggles with Enter');
  await page.keyboard.press('Space');
  const afterSpace = await page
    .locator('#faq-trigger-0')
    .getAttribute('aria-expanded');
  assert(afterSpace === initialExpanded, 'FAQ accordion toggles with Space');

  const loginPage = await context.newPage();
  await gotoReady(loginPage, '/');
  await pressTabTo(
    loginPage,
    (item) => item.tag === 'A' && item.text === 'Sign in',
    { label: 'Sign in link' },
  );
  await loginPage.keyboard.press('Enter');
  await loginPage.waitForURL('**/login');
  assert(
    await loginPage.getByRole('heading', { name: 'Welcome back.' }).isVisible(),
    'Landing Sign in link opens the login page via keyboard',
  );
  await loginPage.keyboard.press('Tab');
  const loginSkip = await activeInfo(loginPage);
  assert(
    loginSkip.className.includes('skip-link'),
    'Login page exposes a keyboard skip link',
  );
  await context.close();
}

async function runMobileMenuChecks() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await gotoReady(page, '/');

  const menuButtonInfo = await pressTabTo(
    page,
    (item) => item.ariaLabel === 'Open menu',
    { label: 'mobile menu button' },
  );
  assert(
    menuButtonInfo.tag === 'BUTTON',
    'Mobile menu button is reachable by Tab',
  );
  await page.keyboard.press('Enter');
  assert(
    (await page
      .locator('button[aria-controls="mobile-navigation"]')
      .getAttribute('aria-expanded')) === 'true',
    'Mobile menu opens with Enter',
  );
  await page.keyboard.press('Escape');
  const closedInfo = await activeInfo(page);
  assert(
    (await page
      .locator('button[aria-controls="mobile-navigation"]')
      .getAttribute('aria-expanded')) === 'false',
    'Mobile menu closes with Escape',
  );
  assert(
    closedInfo.ariaLabel === 'Open menu',
    'Escape returns focus to the menu button',
  );
  await context.close();
}

async function runConsoleChecks() {
  const botToken = process.env.QA_TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    console.error(
      'Skipping console keyboard checks: set QA_TELEGRAM_BOT_TOKEN to run them.',
    );
    return;
  }

  const telegramId = Number(process.env.QA_KEYBOARD_USER_ID ?? '990000222');
  const cookies = [];
  let loggedIn = false;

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
    loggedIn = true;

    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: 'reduce',
    });
    await context.addCookies(
      cookies.map((cookie) => ({
        name: cookie.name,
        value: cookie.value,
        url: `${BASE_URL}/`,
      })),
    );
    const page = await context.newPage();
    await gotoReady(page, '/console');

    await page.keyboard.press('Tab');
    let info = await activeInfo(page);
    assert(
      info.className.includes('skip-link'),
      'Console first Tab reaches the skip link',
    );
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    info = await activeInfo(page);
    assert(
      info.id === 'console-main',
      'Console skip link moves focus to main content',
    );

    const addButtonInfo = await pressTabTo(
      page,
      (item) => item.tag === 'BUTTON' && item.text.includes('Add monitor'),
      { label: 'Add monitor button' },
    );
    assert(
      addButtonInfo.tag === 'BUTTON',
      'Add monitor is reachable by keyboard',
    );
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Add monitor' });
    await dialog.waitFor({ state: 'visible' });
    let dialogInfo = await activeInfo(page);
    assert(
      dialogInfo.insideDialog,
      'Add monitor dialog takes focus when opened',
    );

    await pressTabTo(page, (item) => item.id === 'monitor-name', {
      label: 'monitor name input',
    });
    await page.keyboard.type('Keyboard Monitor');
    await page.keyboard.press('Tab');
    const urlInfo = await activeInfo(page);
    assert(urlInfo.id === 'monitor-url', 'Tab moves from name to URL input');
    await page.keyboard.type('https://example.com/');

    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Monitor created.' }).waitFor();
    assert(
      (await activeInfo(page)).insideDialog,
      'Focus stays in the dialog after keyboard form submission',
    );

    const openMonitorInfo = await pressTabTo(
      page,
      (item) => item.tag === 'A' && item.text === 'Open monitor',
      { label: 'Open monitor link' },
    );
    assert(
      openMonitorInfo.insideDialog,
      'Success actions are reachable by Tab',
    );
    await page.keyboard.press('Enter');
    await page.waitForURL('**/console/monitors/**');
    await page
      .getByRole('heading', { name: 'Keyboard Monitor' })
      .waitFor({ timeout: 15_000 });
    assert(
      page.url().includes('/console/monitors/'),
      'Keyboard-only flow creates a monitor and opens its detail page',
    );
    await context.close();
  } finally {
    if (loggedIn && cookies.length > 0) {
      try {
        await apiRequest('/users/me/', { method: 'DELETE', cookies }, cookies);
        console.error('Keyboard QA fixture account cleaned up.');
      } catch (error) {
        console.error(
          'Failed to clean up keyboard QA fixture account:',
          error instanceof Error ? error.message : error,
        );
      }
    }
  }
}

async function runAdminChecks() {
  const username = process.env.QA_ADMIN_USERNAME?.trim();
  const password = process.env.QA_ADMIN_PASSWORD;
  if (!username || !password) {
    console.error(
      'Skipping admin keyboard checks: set QA_ADMIN_USERNAME and QA_ADMIN_PASSWORD to run them.',
    );
    return;
  }

  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await gotoReady(page, '/admin/login');

  await pressTabTo(page, (item) => item.id === 'admin-username', {
    label: 'admin username input',
  });
  await page.keyboard.type(username);
  await page.keyboard.press('Tab');
  const passwordInfo = await activeInfo(page);
  assert(
    passwordInfo.id === 'admin-password',
    'Admin form tabs from username to password',
  );
  await page.keyboard.type(password);
  await page.keyboard.press('Enter');
  await page.waitForURL(`${BASE_URL}/admin`);
  await page.getByRole('heading', { name: 'Overview' }).waitFor();
  assert(
    await page.getByRole('heading', { name: 'Overview' }).isVisible(),
    'Admin sign in and overview work via keyboard only',
  );
  await context.close();
}

try {
  await runLandingChecks();
  await runMobileMenuChecks();
  await runConsoleChecks();
  await runAdminChecks();
  console.log(
    JSON.stringify(
      {
        passed: checks.length,
        checks,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
