// Shared by drive.mjs and screenshots.mjs: finds Chrome or Edge, opens pages, signs in.
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The value after `--name` on the command line. */
export function option(name) {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : undefined;
}

export const baseUrl = () => (option('base') ?? 'http://localhost:3008').replace(/\/+$/, '');

export async function launch() {
  const executablePath = CANDIDATES.find((path) => existsSync(path));
  if (!executablePath) throw new Error('Chrome or Edge not found. Set CHROME_PATH.');
  const browser = await puppeteer.launch({ executablePath, headless: true });
  // The tracker ignores visits of robots, and "HeadlessChrome" is one. Behave like a person's browser.
  const agent = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async () => {
    const page = await newPage();
    await page.setUserAgent({ userAgent: agent });
    return page;
  };
  return browser;
}

/** Signs a page in as a demo user through the API; the session cookie does the rest. */
export async function signIn(page, base, role) {
  await page.goto(`${base}/en/login`, { waitUntil: 'domcontentloaded' });
  const status = await page.evaluate(async (email) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Demo@123' }),
    });
    return res.status;
  }, `${role}@nisba.demo`);
  if (status !== 200) throw new Error(`Demo login failed (${status}). Is the API seeded?`);
}

/** Collects what a user would never notice but a developer should: errors and failed requests. */
export function watch(page) {
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warn'].includes(message.type())) problems.push(message.text().slice(0, 200));
  });
  page.on('pageerror', (error) => problems.push(String(error).slice(0, 300)));
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(`${res.status()} ${res.url()}`);
  });
  return problems;
}
