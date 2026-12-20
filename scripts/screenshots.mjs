#!/usr/bin/env node
// Takes the screenshots for the README from the running app, as the demo analyst.
//   pnpm screenshots                            # all of them, into docs/screenshots
//   pnpm screenshots --only live,attribution
// Start from freshly seeded demo data: the pictures show whatever the shop holds. The picture of the
// thank-you page buys something.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { baseUrl, launch, option, signIn, sleep, watch } from './browser.mjs';

const BASE = baseUrl();
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const DESKTOP = 1440;
const PHONE = 390;

const browser = await launch();
const page = await browser.newPage();
const problems = watch(page);
await mkdir(OUT, { recursive: true });
await signIn(page, BASE, 'analyst');

const ready = (selector, timeout = 30_000) =>
  page.waitForSelector(selector, { visible: true, timeout });
async function click(selector) {
  const target = await ready(`${selector}:not(:disabled)`);
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await target.click();
}

/** The detail page of a finished test that found something. */
async function experiment(channel) {
  await page.goto(`${BASE}/en/experiments`, { waitUntil: 'networkidle2' });
  await ready('[data-experiment]');
  return page.$$eval(
    '[data-experiment]',
    (all, name) =>
      `/experiments/${all.find((el) => el.innerText.includes(name)).dataset.experiment}`,
    channel,
  );
}

/** An order with several visits, opened in the side panel. */
async function openOrder() {
  await ready('[data-order]');
  await page.$$eval('[data-order]', (rows) =>
    rows
      .map((row) => [row, row.querySelector('[title*=","]')?.title.split(',').length ?? 0])
      .sort((a, b) => b[1] - a[1])[0][0]
      .click(),
  );
  await ready('[data-drawer="ready"]');
}

async function liveThrough() {
  await click('[data-action="live-through"]');
  await ready('[data-lived]', 90_000);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function question() {
  await click('[data-example]');
  await ready('[data-answer]');
}

/** Three ads, one purchase, and the journey of the buyer. */
async function buy() {
  if (await page.$('[data-consent-banner]')) await click('[data-consent-answer="yes"]');
  for (const ad of ['tiktok', 'shopping', 'search']) {
    const link = await page.$$eval(
      '[data-ad]',
      (all, key) => all.find((el) => el.dataset.ad === key)?.href,
      ad,
    );
    if (link) await page.goto(link, { waitUntil: 'networkidle2' });
    await sleep(1_500); // the tracker sends in small batches
  }
  await click('[data-product] [data-action="add"]');
  await sleep(600);
  if (!(await page.$('[data-drawer="bag"]'))) await click('[data-action="bag"]');
  await click('[data-action="checkout"]');
  await ready('[data-journey]');
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** On the live page a new order pushes the others down. Wait until two seconds pass without one. */
const atRest = () =>
  page.waitForFunction(
    () => {
      const newest = document.querySelector('[data-order]')?.dataset.order;
      if (window.newest !== newest || !window.since) {
        window.newest = newest;
        window.since = performance.now();
      }
      return performance.now() - window.since > 2_000;
    },
    { polling: 100 },
  );

const agree = async () => {
  if (await page.$('[data-consent-banner]')) await click('[data-consent-answer="yes"]');
};

const tiktok = await experiment('TikTok');
// height: a number keeps the window that tall, "page" grows it to the whole page.
const SHOTS = [
  { name: 'landing', path: '', height: 900, theme: 'dark' },
  { name: 'live', path: '/live', height: 900, theme: 'dark' },
  { name: 'overview', path: '/overview', height: 'page', theme: 'dark' },
  { name: 'attribution', path: '/attribution', height: 'page', theme: 'dark' },
  { name: 'order', path: '/journeys', height: 900, theme: 'dark', act: openOrder },
  { name: 'campaigns', path: '/campaigns', height: 'page', theme: 'light' },
  { name: 'experiment', path: tiktok, height: 'page', theme: 'dark' },
  { name: 'budget', path: '/budget', height: 1320, theme: 'dark', act: liveThrough },
  { name: 'health', path: '/health', height: 1000, theme: 'light' },
  { name: 'ask', path: '/ask', height: 900, theme: 'dark', act: question },
  { name: 'shop', path: '/shop', height: 1240, theme: 'light', act: agree },
  { name: 'thanks', path: '/shop', height: 900, theme: 'dark', act: buy },
  { name: 'live-ar', path: '/live', locale: 'ar', height: 900, theme: 'light' },
  { name: 'mobile-live', path: '/live', width: PHONE, height: 844, theme: 'dark' },
  {
    name: 'mobile-attribution-ar',
    path: '/attribution',
    locale: 'ar',
    width: PHONE,
    height: 844,
    theme: 'dark',
  },
  { name: 'mobile-shop', path: '/shop', width: PHONE, height: 844, theme: 'light', act: agree },
];

const only = option('only')?.split(',');
for (const shot of SHOTS.filter(({ name }) => !only || only.includes(name))) {
  const { name, path, locale = 'en', width = DESKTOP, height, theme, act } = shot;
  await page.evaluate((value) => localStorage.setItem('theme', value), theme);
  await page.setViewport({ width, height: height === 'page' ? 900 : height });
  await page.goto(`${BASE}/${locale}${path}`, { waitUntil: 'networkidle2' });
  await sleep(600);
  if (height === 'page') {
    // Not `fullPage`: that resizes the window while it captures, which can shift Arabic pages.
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewport({ width, height: tall });
  }
  await act?.();
  // The browser of this script has no scrollbars, so the room kept for them would stay empty.
  await page.addStyleTag({ content: 'html { scrollbar-gutter: auto !important }' });
  await sleep(1_500);
  if (path === '/live') await atRest();
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log(`${name}.png`);
}
await browser.close();

const unique = [...new Set(problems)];
if (unique.length) console.log(`\nConsole problems:\n${unique.join('\n')}`);
