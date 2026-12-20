import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/**
 * Where the FastAPI backend runs. The browser only ever calls same-origin /api/* paths and
 * Next.js proxies them, so the refresh-token cookie stays first-party. The tracker script of the
 * demo shop (/api/t.js) and its event collector use the same route.
 */
const API_URL = (process.env.API_URL ?? 'http://127.0.0.1:4008').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  // The Docker image runs the minimal standalone server; local 'pnpm start' uses next start.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  poweredByHeader: false,
  // 'next dev' would write an AGENTS.md into the repository.
  agentRules: false,
  // Next gives up on a proxied request after 30 s; living a budget through 28 simulated days or an
  // answer written by Claude can take longer on a small server.
  experimental: { proxyTimeout: 120_000, agentUpgrade: false },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      // Browsers and crawlers ask for it without reading the page first.
      { source: '/favicon.ico', destination: '/icon.svg' },
    ];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
