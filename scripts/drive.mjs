#!/usr/bin/env node
// Uses the running app the way a person does, in headless Chrome or Edge.
//   pnpm drive                                  # http://localhost:3008, API on 4008 with demo data
//   pnpm drive --base https://nisba.example.com
//   pnpm drive --only shop,budget               # some steps, by function name below
// It buys two things in the demo shop and moves the demo market on by a day. The draft experiment
// that it makes is deleted again.
import { baseUrl, launch, option, sleep, watch } from './browser.mjs';

const BASE = baseUrl();
const results = [];
function check(name, ok, detail = '') {
  results.push(Boolean(ok));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`);
}

const browser = await launch();
let page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const problems = watch(page);

const attribute = (selector, name) =>
  page.$eval(selector, (el, key) => el.getAttribute(key), name).catch(() => null);
const text = (selector) => page.$eval(selector, (el) => el.innerText).catch(() => '');
const count = (selector) => page.$$eval(selector, (all) => all.length);
const open = (path) => page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2' });
const visible = (selector, timeout = 15_000) =>
  page.waitForSelector(selector, { visible: true, timeout });
const gone = (selector) => page.waitForSelector(selector, { hidden: true, timeout: 15_000 });
const path = () => new URL(page.url()).pathname;
async function click(selector) {
  const target = await visible(`${selector}:not(:disabled)`);
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await target.click();
}
async function type(selector, value) {
  await click(selector);
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.type(value);
}

/** Waits until `read` returns something truthy, so steps depend on state and not on timing. */
async function until(read, ms = 15_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
    const value = await read();
    if (value) return value;
  }
  return null;
}

async function signIn(role) {
  await open('/en/login');
  await click(`[data-demo="${role}"]`);
  await until(() => path() === '/en/live', 30_000);
}

async function live() {
  await signIn('owner');
  await page.waitForSelector('[data-live="live"]');
  check('demo button signs in and opens the live page, socket connected', path() === '/en/live');
  check('every page says that the data is simulated', await visible('[data-badge="simulated"]'));
  check('the newest orders are there', (await count('[data-order]')) >= 8);
  const before = await text('[data-moving]');
  const after = await until(async () => {
    const now = await text('[data-moving]');
    return now !== before && now;
  });
  check('the clock of the market runs', after, `${before.trim()} to ${after?.trim()}`);
  await click('[data-action="run-clock"]');
  await sleep(1_500);
  const paused = await text('[data-moving]');
  await sleep(2_500);
  check('it can be paused', (await text('[data-moving]')) === paused);
  await click('[data-action="run-clock"]');

  await click('li [data-order], tr[data-order], button[data-order]');
  await visible('[data-drawer="ready"]');
  const model = await attribute('[data-drawer] [data-credit-model]', 'data-credit-model');
  await click('[data-drawer] [data-model="first_touch"]');
  const changed = await until(
    async () =>
      (await attribute('[data-drawer] [data-credit-model]', 'data-credit-model')) === 'first_touch',
  );
  check('an order shows its visits under every model', changed, `${model} to first_touch`);
  await page.keyboard.press('Escape');
  await gone('[data-drawer]');
}

async function overview() {
  await open('/en/overview');
  const roas = () => text('main dl dd, main [data-kpi="roas"]');
  const first = await roas();
  await click('[data-filter="model"]');
  await click('[data-value="last_touch"]');
  const other = await until(async () => {
    const value = await roas();
    return value !== first && value;
  });
  check(
    'another model gives another ROAS',
    other,
    `${first.split('\n')[0]} to ${other?.split('\n')[0]}`,
  );
  await click('[data-filter="period"]');
  await click('[data-days="7"]');
  await until(() => page.url().includes('days=7'));
  const link = page.url();
  await page.reload({ waitUntil: 'networkidle2' });
  check(
    'model and period are in the link',
    link.includes('model=last_touch') && page.url() === link,
    new URL(link).search,
  );
  await click('[data-filter="model"]');
  await click('[data-value="calibrated"]');
  await click('[data-filter="period"]');
  await click('[data-days="28"]');
}

async function attribution() {
  await open('/en/attribution');
  await visible('[data-rank]');
  const ranks = await page.$$eval('[data-rank]', (all) => all.map((el) => el.dataset.rank));
  check(
    'nine models are graded, the calibrated one wins',
    ranks.length === 9 && ranks[0] === 'calibrated',
  );
  const view = await attribute('[data-matrix]', 'data-matrix');
  await click('[data-value="share"]');
  check(
    'the table shows errors or shares',
    await until(async () => (await attribute('[data-matrix]', 'data-matrix')) !== view),
  );
}

async function journeys() {
  await open('/en/journeys');
  await visible('[data-order]');
  const first = await attribute('[data-order]', 'data-order');
  await click('[data-action="next-page"]');
  const second = await until(async () => {
    const id = await attribute('[data-order]', 'data-order');
    return id && id !== first && id;
  });
  check('orders have pages', second);
  const number = (await text(`[data-order="${second}"]`)).match(/(SS|WEB)-\w+/)?.[0] ?? '';
  await type('[data-filter="order-search"]', number);
  check(
    'an order is found by its number',
    await until(async () => (await count('[data-order]')) === 1),
    number,
  );
  await click(`[data-order="${second}"]`);
  check('and opens with its journey', await visible('[data-drawer="ready"]'));
  await page.keyboard.press('Escape');
  await gone('[data-drawer]');
}

async function campaigns() {
  await open('/en/campaigns');
  await visible('[data-open="tiktok"]');
  const rows = await count('[data-row]');
  await click('[data-open="tiktok"]');
  check(
    'a channel opens into its campaigns',
    await until(async () => (await count('[data-row]')) > rows),
    `${rows} to ${await count('[data-row]')} rows`,
  );
  const order = () => page.$$eval('[data-open]', (all) => all.map((el) => el.dataset.open).join());
  const before = await order();
  await click('[data-sort="roas"]');
  check('the table sorts', await until(async () => (await order()) !== before));
}

async function experiments() {
  await open('/en/experiments');
  await visible('[data-experiment]');
  const listed = await count('[data-experiment]');
  check('finished and running tests are listed', listed >= 4, `${listed} tests`);
  await page.$$eval('[data-experiment]', (all) =>
    all.find((el) => el.innerText.includes('TikTok')).click(),
  );
  await visible('[data-verdict]');
  check(
    'a finished test says what it found',
    (await attribute('[data-verdict]', 'data-verdict')) === 'effect',
  );

  await open('/en/experiments');
  await click('[data-action="plan-experiment"]');
  await click('[data-channel="snapchat"]');
  await visible('[data-design]', 60_000);
  check('regions are proposed for a new test', (await count('[data-design]')) > 1);
  await click('[data-action="create-draft"]');
  await until(() => /\/experiments\/[0-9a-f-]{36}$/.test(path()), 30_000);
  const draft = path();
  check('a draft is saved', /[0-9a-f-]{36}$/.test(draft));
  await click('[data-action="delete-experiment"]');
  await click('[data-action="delete-experiment-confirm"]');
  await until(() => path() === '/en/experiments');
  check(
    'and deleted after a second question',
    await until(async () => (await count('[data-experiment]')) === listed),
  );
}

async function budget() {
  await open('/en/budget');
  await visible('[data-worth]');
  check('every ad channel has a plan', (await count('[data-plan]')) === 7);
  await click('[data-action="live-through"]');
  await visible('[data-lived]', 90_000);
  const promised = Number(await attribute('[data-worth]', 'data-worth'));
  const lived = Number(await attribute('[data-lived]', 'data-lived'));
  check(
    'the plan is lived through for 28 days, next to its promise',
    Number.isFinite(lived),
    `promised ${promised}, earned ${lived} a day`,
  );
}

async function health() {
  await open('/en/health');
  await visible('[data-check]');
  check('six checks', (await count('[data-check]')) === 6);
  await visible('[data-event]');
  await click('[data-value="order"]');
  const only = await until(async () => {
    const types = await page.$$eval('[data-event]', (all) => all.map((el) => el.dataset.type));
    return types.length > 0 && types.every((value) => value === 'order');
  });
  check('events can be filtered', only);
  await click('[data-event]');
  check('an event shows what was sent and understood', await visible('[data-drawer="event"]'));
  await page.keyboard.press('Escape');
  await gone('[data-drawer="event"]');
}

async function ask() {
  await open('/en/ask');
  await click('[data-example]');
  await visible('[data-answer]', 30_000);
  check('an example question is answered', true, (await text('[data-answer]')).split('\n')[0]);
  await type('form input, form textarea', 'كم كان الإيراد الأسبوع الماضي؟');
  await page.keyboard.press('Enter');
  const answered = await until(
    async () => (await attribute('[data-answer]', 'data-answer')) === 'summary',
    30_000,
  );
  check('a question in Arabic as well', answered);
}

async function settings() {
  await open('/en/settings');
  await visible('main [role="tab"], main nav a');
  check('the settings open', (await text('main')).length > 100);
}

async function alerts() {
  await open('/en/overview');
  await click('[data-unread]');
  await visible('[data-alert]');
  check('planted accidents were noticed', (await count('[data-alert]')) >= 3);
  await page.keyboard.press('Escape');
}

async function skipDay() {
  await open('/en/live');
  const before = await attribute('[data-clock]', 'data-clock');
  await click('[data-menu="skip"]');
  await click('[data-skip="1"]');
  const after = await until(async () => {
    const now = await attribute('[data-clock]', 'data-clock');
    return now !== before && now;
  }, 120_000);
  check('a day can be skipped', after, `${before} to ${after}`);
}

async function shop() {
  const visitor = await browser.createBrowserContext();
  const staff = page;
  try {
    page = await visitor.newPage();
    await page.setUserAgent({ userAgent: await staff.evaluate(() => navigator.userAgent) });
    await page.setViewport({ width: 1440, height: 900 });
    const seen = watch(page);
    await open('/en/shop');
    await click('[data-consent-answer="yes"]');
    await gone('[data-consent-banner]');
    const ad = await page.$eval('[data-ad*="tiktok"], [data-ad]', (el) => el.dataset.ad);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      click(`[data-ad="${ad}"]`),
    ]);
    check('an ad leads into the shop with its campaign link', page.url().includes('utm_'), ad);
    await sleep(1_500); // the tracker sends in small batches
    await click('[data-product] [data-action="add"]');
    await until(async () => (await attribute('[data-action="bag"]', 'data-count')) === '1');
    if (!(await page.$('[data-drawer="bag"]'))) await click('[data-action="bag"]');
    await click('[data-action="checkout"]');
    await until(() => path().startsWith('/en/shop/thanks/'), 30_000);
    await visible('[data-journey]', 30_000);
    const steps = Number(await attribute('[data-journey]', 'data-journey'));
    check('the buyer sees the own journey', steps >= 1, `${steps} visits`);
    await click('[data-model="last_touch"]');
    check(
      'and how another model would share it',
      await until(
        async () => (await attribute('[data-credit-model]', 'data-credit-model')) === 'last_touch',
      ),
    );

    await page.evaluate(() => localStorage.clear());
    await open('/en/shop');
    await click('[data-consent-answer="no"]');
    await click('[data-product] [data-action="add"]');
    await until(async () => (await attribute('[data-action="bag"]', 'data-count')) === '1');
    if (!(await page.$('[data-drawer="bag"]'))) await click('[data-action="bag"]');
    await click('[data-action="checkout"]');
    await visible('[data-journey="none"]', 30_000);
    check('without consent the order counts, but nobody is followed', true);
    problems.push(...seen);
  } finally {
    page = staff;
    await visitor.close();
  }
}

async function languages() {
  await open('/en/overview');
  await click('[data-locale-switch="ar"]');
  const arabic = await until(
    async () => path() === '/ar/overview' && (await page.evaluate(() => document.dir)) === 'rtl',
  );
  check('Arabic opens the same page from right to left', arabic);
  const theme = () => page.evaluate(() => document.documentElement.className);
  const before = await theme();
  await click('[data-action="theme"]');
  check('light and dark', await until(async () => (await theme()) !== before));
  await click('[data-action="theme"]');
  await click('[data-locale-switch="en"]');
  await until(() => path() === '/en/overview');
}

const PAGES = [
  '',
  '/live',
  '/overview',
  '/attribution',
  '/journeys',
  '/campaigns',
  '/experiments',
  '/experiments/new',
  '/budget',
  '/health',
  '/ask',
  '/settings',
  '/shop',
];

async function phone() {
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const wide = [];
  for (const locale of ['en', 'ar']) {
    for (const route of PAGES) {
      await open(`/${locale}${route}`);
      await sleep(400);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 1) wide.push(`/${locale}${route} +${extra}`);
    }
  }
  check(`${PAGES.length * 2} pages fit a phone`, wide.length === 0, wide.join(', '));
  await open('/en/live');
  await click('[data-menu="nav"]');
  await click('[role="dialog"] a[href$="/budget"]');
  check('the menu works on a phone', await until(() => path() === '/en/budget'));
  await page.setViewport({ width: 1440, height: 900 });
}

async function signOut() {
  await open('/en/live');
  await click('[data-menu="user"]');
  await click('[data-action="sign-out"]');
  await until(() => !path().endsWith('/live'));
  await open('/en/budget');
  check('signed out means signed out', await until(() => path() === '/en/login'));
}

async function viewer() {
  await signIn('viewer');
  await visible('[data-clock]');
  check('a viewer cannot move the market', (await count('[data-action="run-clock"]')) === 0);
  await open('/en/experiments');
  await visible('[data-experiment]');
  const start = await page.$('[data-action="plan-experiment"]:not(:disabled)');
  check('or start experiments', start === null);
}

const STEPS = {
  live,
  overview,
  attribution,
  journeys,
  campaigns,
  experiments,
  budget,
  health,
  ask,
  settings,
  alerts,
  languages,
  skipDay,
  shop,
  phone,
  signOut,
  viewer,
};
const only = option('only')?.split(',');
if (only && !only.includes('live')) await signIn('owner');
for (const [name, step] of Object.entries(STEPS)) {
  if (only && !only.includes(name)) continue;
  try {
    await step();
  } catch (error) {
    check(name, false, `${String(error).split('\n')[0]} at ${page.url()}`);
  }
}
const unique = [...new Set(problems)];
check('no errors or warnings in the console', unique.length === 0, unique.slice(0, 5).join(' | '));
await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
