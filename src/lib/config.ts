const trimmed = (value: string) => value.replace(/\/+$/, '');

export const SITE_URL = trimmed(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3008');
export const WS_URL = trimmed(process.env.NEXT_PUBLIC_WS_URL ?? 'ws://127.0.0.1:4008');

const REPO = 'https://github.com/vaseem148/Multi-Touch-Attribution-MTA-Real-Time-ROAS-Engine';
export const WEB_REPO = `${REPO}-fe`;
export const API_REPO = `${REPO}-be`;

export const DEMO_PASSWORD = 'Demo@123';
export const DEMO_ACCOUNTS = [
  { key: 'owner', email: 'owner@nisba.demo' },
  { key: 'analyst', email: 'analyst@nisba.demo' },
  { key: 'viewer', email: 'viewer@nisba.demo' },
] as const;
