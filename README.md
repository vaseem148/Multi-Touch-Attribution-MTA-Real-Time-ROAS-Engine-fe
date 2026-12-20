# Nisba

**Find out which ads cause sales.** Meta, Google and TikTok each claim the same order. Nisba (نسبة, Arabic for
"share" and "ratio") splits every order over the visits before it, shows the return of each channel while it
happens, and switches ads off in a few regions to measure what clicks cannot show.

This repository is the web app (Next.js, English and Arabic). The API (Python, FastAPI, PostgreSQL) lives in
**[Multi-Touch-Attribution-MTA-Real-Time-ROAS-Engine-be](https://github.com/vaseem148/Multi-Touch-Attribution-MTA-Real-Time-ROAS-Engine-be)**.

![Live page with the credit river](docs/screenshots/live.png)

> The demo shop "Sidra & Salt", its customers and its ad accounts are simulated, and every page says so. That is
> the point: in a simulated market the true effect of every ad is known, so every method can be graded.

|         |                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------ |
| Stack   | Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI                   |
| Data    | TanStack Query 5, types generated from the API's OpenAPI schema                                        |
| Charts  | Hand-written SVG, no chart library: credit river, intervals, waterfalls, response curves               |
| i18n    | next-intl 4 with typed messages, full right-to-left layout, Geist and IBM Plex Sans Arabic             |
| Live    | WebSocket with single-use tickets; events refresh exactly the queries they affect                      |
| Quality | 149 unit tests, ESLint, Prettier, an end-to-end smoke test and a run through the app in a real browser |

## Screenshots

|                                                                                                             |                                                                                                               |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ![Attribution](docs/screenshots/attribution.png) Nine models against the truth: eight of them fail together | ![Experiment](docs/screenshots/experiment.png) What TikTok really brings, measured by switching it off        |
| ![Overview](docs/screenshots/overview.png) ROAS, what platforms claim, why it changed, and late orders      | ![Budget](docs/screenshots/budget.png) A plan, the judgement of the experiments, and 28 days lived through it |
| ![Order](docs/screenshots/order.png) One order, its visits on every device, and who gets the credit         | ![Campaigns](docs/screenshots/campaigns.png) Channels and campaigns, light mode                               |
| ![Demo shop](docs/screenshots/shop.png) The demo shop: arrive through an ad                                 | ![Thank-you page](docs/screenshots/thanks.png) Your own journey, right after you bought something             |
| ![Ask](docs/screenshots/ask.png) Questions in English or Arabic, answered from the reports                  | ![Data health](docs/screenshots/health.png) Is anything missing in the data?                                  |
| ![Landing page](docs/screenshots/landing.png) Landing page                                                  | ![Live page in Arabic](docs/screenshots/live-ar.png) Live page in Arabic                                      |

|                                                           |                                                                               |                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| ![Live page on a phone](docs/screenshots/mobile-live.png) | ![Attribution on a phone, Arabic](docs/screenshots/mobile-attribution-ar.png) | ![Shop on a phone](docs/screenshots/mobile-shop.png) |

## Run it

You need Node 22, pnpm 11 and the API on port 4008. The API brings its own PostgreSQL, so it is two commands: see its
[README](https://github.com/vaseem148/Multi-Touch-Attribution-MTA-Real-Time-ROAS-Engine-be#quick-start).

```bash
cp .env.example .env.local   # the defaults point at http://127.0.0.1:4008
pnpm install
pnpm dev                     # http://localhost:3008
```

The login page has a button for each demo account (password `Demo@123`): `owner@nisba.demo`, `analyst@nisba.demo` and
`viewer@nisba.demo`.

**Try this first**

1. Open the demo shop, agree to tracking, click on two or three ads and order a candle. The thank-you page shows your
   own journey and how nine models share the credit.
2. Open **Live** as owner: your order is there. The market runs on by itself; skip a day to see alerts arrive.
3. Open **Attribution**, then the TikTok experiment. Clicks give TikTok a ROAS of 0.20. The experiment measured 2.79, and
   the truth is 3.05.
4. Open **Budget** and live through a plan for 28 days. Then choose another model and compare its promise with what it earns.

| Script                                               | What it does                                                                                    |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start`             | Next.js on port 3008. Building does not need the API                                            |
| `pnpm test`                                          | Vitest: message parity, formats, filters, credit figures, plans, CSV reading, session handling  |
| `pnpm lint` · `pnpm typecheck` · `pnpm format:check` | ESLint, `next typegen` with `tsc`, Prettier                                                     |
| `pnpm gen:api`                                       | Regenerates `src/lib/api/schema.d.ts` from the running API                                      |
| `pnpm smoke`                                         | Checks the running app and API from the tracker to the report; buys one candle                  |
| `pnpm drive`                                         | Uses the app in headless Chrome: clicks, types, buys, skips a day, visits every page on a phone |
| `pnpm screenshots`                                   | Retakes the pictures above                                                                      |

`drive` and `screenshots` use `puppeteer-core` with the Chrome or Edge you already have. Set `CHROME_PATH` if it is in an
unusual place.

## What is in it

- **Live**: a credit river. Dots are visits of the last hour, ribbons carry the value of each order to the channels that
  earned it. New orders arrive within about a second.
- **Overview**: ROAS and seven other numbers against the period before, what the platforms claim together, the causes of a
  change in ROAS that add up exactly, and what recent days will be worth when late orders have arrived.
- **Attribution**: the same orders split by nine models, with the error of each model per channel.
- **Journeys**: how many visits and days people need, who opens and who closes, common paths, and every order with its
  visits on several devices.
- **Campaigns**: a table of channels and their campaigns with the credited and the claimed ROAS on one scale. CSV export.
- **Experiments**: plan a regional test with its price and the smallest effect it could find, start it, and read the result
  with its uncertainty. A useful result corrects the credit of the channel.
- **Budget**: the best split under any model, limits per channel, what the experiments expect of it, and a race through the
  next 28 simulated days.
- **Data health**: six checks, visits and orders per hour, an event debugger, and code for the shop's website and server.
- **Ask**: questions in English or Arabic. Claude, if the API has a key, only chooses the report. Otherwise rules do, and
  the answer says which.
- **Settings**: shop, members, keys, channel rules with a tester, ad spend from Meta or CSV files with a dry run, alert
  rules, and erasing a person.
- **Demo shop**: a small storefront with its own look, a consent banner that treats both answers alike, five ads to arrive
  through, and no payment.

Viewers see everything and can change nothing. Analysts plan, the owner also manages people and keys.

## How it is built

```
src/
  app/[locale]/        routes; (app)/ is the signed-in shell, shop/ the demo shop
  components/          one folder per screen, plus charts/, figures/ and ui/ (Radix wrapped in Tailwind)
  lib/api/             fetch client, generated schema, named types
  lib/                 auth, realtime, queries, filters, formats, chart scales, the maths of the figures
  i18n/                locale routing, typed messages, metadata
messages/              en.json and ar.json, kept in step by a test
scripts/               smoke, drive, screenshots, gen-api
```

**Sessions.** The browser only calls `/api/*` on its own origin, and Next.js forwards it to the API. That keeps the refresh
cookie first-party and `HttpOnly`, while the access token stays in memory. Parallel requests share one refresh. If the API
is restarting, the app waits and offers "Try again" instead of signing you out.

**Live updates.** The socket gets a single-use ticket over REST and subscribes to the open shop. Each event marks only the
queries it affects as stale. After a reconnect everything is read once, since events sent in between are gone.

**Filters live in the address.** Period and model are in the link, so a view can be shared, and they are remembered, so
they survive a click to another page.

**Charts.** Gold is money, cyan is what an experiment measured or what is known to be true, and every channel keeps one
colour and a two-letter sign, so nothing depends on colour alone. Each chart has a table view. Scales still run from left to
right in Arabic; labels, tables and the river follow the page.

**Arabic is not an afterthought.** Layout uses logical properties, Radix components get the direction from a provider, names
in the other script are isolated, and counts use Arabic's own plural forms.

**Honest by design.** Simulated data carries a badge on every page. Ranges are shown next to estimates, channels without an
experiment are marked, and the landing page has a section on what the product does not do.

## Environment

| Variable               | Purpose                                                     |
| ---------------------- | ----------------------------------------------------------- |
| `API_URL`              | Where `/api/*` is forwarded. Read at build time             |
| `NEXT_PUBLIC_WS_URL`   | The API's WebSocket address. Sockets go straight to the API |
| `NEXT_PUBLIC_SITE_URL` | The app's public address, for metadata and share links      |

## Docker, CI and deploy

```bash
docker build -t nisba-web --build-arg API_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_WS_URL=wss://api.example.com .
docker run -p 3008:3008 nisba-web
```

[GitHub Actions](.github/workflows/ci.yml) checks formatting, lint, types, tests and the build, then builds the image. On
Vercel, import the repository and set the three variables; [`vercel.json`](vercel.json) pins pnpm 11. Then add the site's
address to `WEB_ORIGIN` on the API, which checks it for CORS and for sockets.

## Known limitations

- All numbers come from one simulated shop. Another market gives other results.
- Costs are read directly from Meta only. Other platforms come as CSV files.
- Budgets can be applied to the demo market only. For a real shop the plan is a proposal.
- The browser run covers Chrome and Edge, not Safari or Firefox.
- There is no offline mode; without the API the app shows its error states.

Licensed under [MIT](LICENSE).
