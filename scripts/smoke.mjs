#!/usr/bin/env node
// End-to-end smoke test against a running stack: the web app (which proxies /api) and the API with
// its demo shop.
//   pnpm smoke                                      # http://localhost:3008, ws://127.0.0.1:4008
//   pnpm smoke --base https://nisba.example.com --ws wss://nisba-api.example.com
//   pnpm smoke --skip-day                           # also moves the demo market on by one day
// It buys a candle in the demo shop. The draft experiment and the key that it makes are removed.
import { createHmac, randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const option = (name, fallback) =>
  (args.includes(name) ? args[args.indexOf(name) + 1] : fallback).replace(/\/+$/, '');
const BASE = option('--base', 'http://localhost:3008');
const WS = option('--ws', 'ws://127.0.0.1:4008');
const PASSWORD = 'Demo@123';
// The collector ignores robots, so the visits of this script come from a browser.
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/141.0 Safari/537.36';

const results = [];
const cleanup = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (values) => values.reduce((total, value) => total + value, 0);
const near = (a, b, tolerance = 0.01) => Math.abs(a - b) <= tolerance;

function check(name, ok, detail = '') {
  results.push(Boolean(ok));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

async function call(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
  });
  const type = res.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await res.json() : await res.text();
  return { status: res.status, data, type, headers: res.headers };
}

const post = (path, token, body = {}) => call(path, { method: 'POST', token, body });
const refusal = (res) => `${res.status} ${res.data?.error?.code ?? ''}`.trim();

/** Opens the realtime socket with a single-use ticket and collects every event. */
async function listen(token, workspaceId) {
  const { data } = await post('/api/ws/ticket', token);
  const url = `${WS}/api/ws?ticket=${encodeURIComponent(data.ticket)}`;
  const socket = new WebSocket(url);
  const events = [];
  socket.onmessage = (message) => {
    const event = JSON.parse(message.data);
    events.push(event);
    if (event.type === 'hello') socket.send(JSON.stringify({ type: 'subscribe', workspaceId }));
  };
  const until = async (test, ms) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      const found = events.find(test);
      if (found) return found;
    }
    return null;
  };
  return { url, until, close: () => socket.close() };
}

/** Whether a socket opens at all, for tickets that must be refused. */
const opens = (url) =>
  new Promise((resolve) => {
    const socket = new WebSocket(url);
    socket.onmessage = () => {
      resolve(true);
      socket.close();
    };
    socket.onerror = () => resolve(false);
    socket.onclose = () => resolve(false);
  });

async function pages() {
  for (const [locale, dir] of [
    ['en', 'ltr'],
    ['ar', 'rtl'],
  ]) {
    for (const path of ['', '/shop']) {
      const page = await call(`/${locale}${path}`);
      check(
        `GET /${locale}${path} is server rendered, dir="${dir}"`,
        page.status === 200 && page.data.includes(`dir="${dir}"`),
        String(page.status),
      );
    }
  }
  const login = await call('/en/login');
  check('the login page offers the demo accounts', login.data.includes('data-demo="owner"'));
  const missing = await call('/en/no-such-page');
  check('unknown pages answer 404', missing.status === 404, String(missing.status));
  const tracker = await call('/api/t.js');
  check(
    'the tracker script comes through the proxy and is small',
    tracker.type.includes('javascript') && tracker.data.length < 8_000,
    `${tracker.data.length} characters`,
  );
}

async function seeded() {
  let health;
  for (const end = Date.now() + 360_000; Date.now() < end; await sleep(2_000)) {
    health = await call('/api/health');
    if (health.status === 200 && ['done', 'off'].includes(health.data.seed?.state)) break;
  }
  check(
    'API healthy through the proxy, demo data seeded',
    health.status === 200 && health.data.database === 'ok' && health.data.seed.state === 'done',
    `migration ${health.data.migration}, realtime ${health.data.realtime}`,
  );
}

async function logins() {
  const tokens = {};
  for (const role of ['owner', 'analyst', 'viewer']) {
    const email = `${role}@nisba.demo`;
    const res = await post('/api/auth/login', undefined, { email, password: PASSWORD });
    tokens[role] = res.data?.accessToken;
    check(`demo login ${email}`, res.status === 200 && tokens[role], String(res.status));
  }
  const wrong = await post('/api/auth/login', undefined, {
    email: 'owner@nisba.demo',
    password: 'not-the-password',
  });
  check('a wrong password is refused', wrong.status === 401, refusal(wrong));
  return tokens;
}

/** A refresh cookie works again for a moment, because a reloaded page loses the new one. */
async function session() {
  const login = await post('/api/auth/login', undefined, {
    email: 'viewer@nisba.demo',
    password: PASSWORD,
  });
  const cookie = login.headers.getSetCookie()[0];
  check(
    'the refresh cookie is HttpOnly',
    /HttpOnly/i.test(cookie) && /Path=\/api\/auth/i.test(cookie),
  );
  const headers = { Cookie: cookie.split(';')[0] };
  const twice = [];
  for (let i = 0; i < 2; i += 1) {
    twice.push((await call('/api/auth/refresh', { method: 'POST', headers })).status);
  }
  check('a page reloaded while it loads stays signed in', twice.join() === '200,200', twice.join());
}

async function reports(token, ws) {
  const overview = {};
  for (const model of ['last_touch', 'shapley', 'calibrated']) {
    overview[model] = (await call(`${ws}/overview?model=${model}`, { token })).data.kpis;
  }
  check(
    'the revenue of the shop does not depend on the model, ROAS does',
    overview.last_touch.revenue.value > 100_000 &&
      overview.last_touch.revenue.value === overview.calibrated.revenue.value &&
      overview.last_touch.roas.value !== overview.calibrated.roas.value,
    Object.values(overview)
      .map((kpis) => kpis.roas.value.toFixed(2))
      .join(' / '),
  );

  const { data: models } = await call(`${ws}/models`, { token });
  const totals = Object.values(models.revenue).map((row) => sum(Object.values(row)));
  check(
    'nine models give away the same total',
    totals.length === 9 && totals.every((total) => near(total, totals[0], 0.05)),
    `AED ${Math.round(totals[0]).toLocaleString('en')}`,
  );
  const { calibrated, ...clicks } = models.accuracy;
  check(
    'experiments put more revenue in the right place than any click model',
    calibrated > Math.max(...Object.values(clicks)),
    `${(calibrated * 100).toFixed(1)}% against ${(Math.max(...Object.values(clicks)) * 100).toFixed(1)}%`,
  );

  const { data: orders } = await call(`${ws}/orders?pageSize=50`, { token });
  const long = orders.items.filter((order) => order.path.length > 2 && !order.refunded).slice(0, 5);
  const split = [];
  for (const { id } of long) {
    const { data: order } = await call(`${ws}/orders/${id}`, { token });
    const names = Object.keys(order.touches[0].credit).filter((model) => model !== 'calibrated');
    split.push(
      names.length === 8 &&
        names.every((model) => near(sum(order.touches.map((t) => t.credit[model])), order.revenue)),
    );
  }
  check(
    'the credit of an order adds up to the order, for every model',
    split.length === 5 && split.every(Boolean),
    `${split.length} orders with three or more visits`,
  );

  const { data: performance } = await call(`${ws}/performance`, { token });
  const ads = performance.rows.filter((row) => row.spend > 0);
  check(
    'every ad channel reports spend, revenue and ROAS',
    ads.length >= 7 && ads.every((row) => near(row.roas, row.revenue / row.spend)),
    `${ads.length} channels with spend`,
  );
  const csv = await call(`${ws}/performance.csv?level=campaign`, { token });
  check(
    'campaigns export as CSV',
    csv.type.includes('text/csv') && csv.data.trim().split('\n').length > 10,
    `${csv.data.trim().split('\n').length - 1} rows`,
  );
  for (const path of ['live', 'journeys', 'maturity', 'explain', 'alerts', 'tracking/health']) {
    const res = await call(`${ws}/${path}`, { token });
    check(`report ${path}`, res.status === 200, String(res.status));
  }
  const bad = await call(`${ws}/overview?from=2026-13-45`, { token });
  check('a broken date is explained, not a server error', bad.status === 422, refusal(bad));
}

async function experiments(token, ws) {
  const { data: tests } = await call(`${ws}/experiments`, { token });
  const finished = tests.filter((test) => test.status === 'done');
  const inside = ({ result }) =>
    result.iroasLow <= result.trueRoas && result.trueRoas <= result.iroasHigh;
  check(
    'the finished tests caught the true effect in their range',
    finished.length >= 3 && finished.filter(inside).length >= 3,
    finished
      .map(({ result }) => `${result.iroas.toFixed(2)}~${result.trueRoas.toFixed(2)}`)
      .join(', '),
  );
  const planned = await post(`${ws}/experiments/plan`, token, { channel: 'snapchat', weeks: 4 });
  const design = planned.data[0];
  check(
    'a test can be planned, with its price and its smallest visible effect',
    planned.status === 200 && design.regions.length > 0 && design.mde > 0,
    `${design?.regions.length} regions, sees ${(design?.mde * 100).toFixed(0)}% and more`,
  );
  const draft = await post(`${ws}/experiments`, token, {
    name: 'Smoke test draft',
    hypothesis: '',
    channel: 'snapchat',
    regions: design.regions,
    weeks: 4,
  });
  check('a draft can be saved', draft.status === 201, refusal(draft));
  const path = `/api/experiments/${draft.data.id}`;
  cleanup.push(() => call(path, { method: 'DELETE', token }));
}

async function budget(token, ws) {
  const { data: plan } = await post(`${ws}/budget/optimize`, token);
  check(
    'a budget plan spends the same total in better places',
    near(sum(plan.rows.map((row) => row.plan)), plan.totalNow, 1) && plan.gain.expected > 0,
    `experiments expect ${Math.round(plan.gain.expected)} a day, chance ${Math.round(plan.chance * 100)}%`,
  );
  const spend = Object.fromEntries(plan.rows.map((row) => [row.channel, row.plan]));
  const { status, data } = await post(`${ws}/budget/simulate`, token, { spend });
  check(
    'the plan can be lived through for 28 days',
    status === 200 && data.weeks.length === 4,
    `${data.gain > 0 ? '+' : ''}${Math.round(data.gain / 28)} a day`,
  );
}

async function ask(token, ws) {
  for (const [question, intent] of [
    ['Which channel had the best ROAS last month?', 'ranking'],
    ['أي قناة حققت أفضل عائد الشهر الماضي؟', 'ranking'],
    ['Why did ROAS change last week?', 'why_change'],
  ]) {
    const { status, data } = await post(`${ws}/ask`, token, { question });
    check(
      `ask: ${question}`,
      status === 200 && data.intent === intent,
      `${data.source}: ${data.answer}`,
    );
  }
}

/** Three visits on one browser, a purchase, and the journey on the thank-you page. */
async function purchase(token, workspaceId, ws) {
  const { data: shop } = await call('/api/shop');
  check('the demo shop sells something', shop.products.length > 3 && shop.publicKey, shop.name);
  const socket = await listen(token, workspaceId);
  const subscribed = await socket.until((event) => event.type === 'subscribed', 5_000);
  check('realtime socket opens with a ticket', subscribed);
  check('a ticket works only once', !(await opens(socket.url)));

  const now = Date.now();
  const device = randomUUID().replaceAll('-', '');
  const visit = (minutesAgo, query) => ({
    id: randomUUID().replaceAll('-', ''),
    type: 'visit',
    at: now - minutesAgo * 60_000,
    device,
    session: randomUUID().replaceAll('-', ''),
    url: `${BASE}/en/shop${query}`,
    referrer: '',
    engaged: true,
  });
  const events = [
    visit(50, '?utm_source=tiktok&utm_medium=paid_social&utm_campaign=tt_spark'),
    visit(30, '?utm_source=google&utm_medium=cpc&utm_campaign=gb_en'),
    visit(5, ''),
  ];
  const collect = (key, agent) =>
    call('/api/collect', {
      method: 'POST',
      body: JSON.stringify({ key, sentAt: now, events }),
      headers: { 'Content-Type': 'text/plain', 'User-Agent': agent },
    });
  const robot = await collect(shop.publicKey, 'Googlebot/2.1');
  check(
    'visits of robots are not stored',
    robot.data.stored === 0,
    `${robot.data.received} received`,
  );
  const stranger = await collect('nb_pub_unknown_key_000000000000', BROWSER);
  check('an unknown key is refused', stranger.status === 401, refusal(stranger));
  const stored = await collect(shop.publicKey, BROWSER);
  check('visits are collected', stored.data.stored === 3, `${stored.data.stored} stored`);
  const again = await collect(shop.publicKey, BROWSER);
  check(
    'visits that are sent twice count once',
    again.data.stored === 0,
    `${again.data.stored} stored`,
  );

  const bought = await post('/api/shop/checkout', undefined, {
    lines: [{ product: shop.products[0].key, quantity: 1 }],
    region: 'dubai',
    device,
    consent: true,
  });
  check('a purchase works', bought.status === 201 && bought.data.total > 0, bought.data.orderId);
  let own;
  for (const end = Date.now() + 15_000; Date.now() < end; await sleep(300)) {
    own = (await call(`/api/shop/orders/${bought.data.token}`)).data;
    if (own.journey) break;
  }
  const steps = own.journey?.steps ?? [];
  check(
    'the buyer sees the own journey and how it is credited',
    steps.map((step) => step.channel).join() === 'tiktok,google_brand,direct' &&
      near(sum(steps.map((step) => step.credit.linear)), bought.data.total),
    `${((Date.now() - now) / 1000).toFixed(1)} s after the first click`,
  );
  const event = await socket.until(
    (e) => e.type === 'events.processed' && e.orders.length > 0,
    10_000,
  );
  check('the order reaches the dashboard live', event);
  socket.close();
  const found = await call(`${ws}/orders?q=${bought.data.orderId}`, { token });
  check(
    'the order is in the reports',
    found.data.items?.some((order) => order.externalId === bought.data.orderId),
  );
  check('an unknown receipt answers 404', (await call('/api/shop/orders/nope')).status === 404);
}

async function rights(tokens, ws) {
  const { owner, analyst, viewer } = tokens;
  check('reports need a login', (await call(`${ws}/overview`)).status === 401);
  const stranger = await call(`/api/workspaces/${randomUUID()}/overview`, { token: owner });
  check('other shops do not exist for strangers', stranger.status === 404, refusal(stranger));
  const apply = await post(`${ws}/budget/apply`, viewer, { spend: { tiktok: 100 } });
  check('a viewer cannot change budgets', apply.status === 403, refusal(apply));
  const keys = await post(`${ws}/keys`, analyst, { kind: 'secret', name: 'Smoke test' });
  check('an analyst cannot make keys', keys.status === 403, refusal(keys));

  const made = await post(`${ws}/keys`, owner, { kind: 'secret', name: 'Smoke test' });
  check('the owner can, and sees the secret once', made.status === 201 && made.data.secret);
  cleanup.push(() => call(`${ws}/keys/${made.data.key.id}`, { method: 'DELETE', token: owner }));
  const listed = await call(`${ws}/keys`, { token: owner });
  check('the secret never comes back', !JSON.stringify(listed.data).includes(made.data.secret));
  const body = JSON.stringify({ orders: [] });
  const stamp = String(Math.floor(Date.now() / 1000));
  const send = (secret, timestamp) =>
    call('/api/s2s/orders', {
      method: 'POST',
      body,
      headers: {
        'X-Nisba-Key': made.data.key.publicId,
        'X-Nisba-Timestamp': timestamp,
        'X-Nisba-Signature': createHmac('sha256', secret)
          .update(`${timestamp}.${body}`)
          .digest('hex'),
      },
    });
  const forged = await send('not-the-secret', stamp);
  check('an order with a wrong signature is refused', forged.status === 401, refusal(forged));
  const old = await send(made.data.secret, String(Number(stamp) - 86_400));
  check('a recorded request cannot be replayed a day later', old.status === 401, refusal(old));
  const signed = await send(made.data.secret, stamp);
  check(
    'a right signature is accepted, an empty list is not',
    signed.status === 422,
    refusal(signed),
  );
}

async function skipDay(token, ws) {
  const before = (await call(`${ws}/demo`, { token })).data;
  const started = await post(`${ws}/demo/advance`, token, { days: 1 });
  let after = before;
  for (const end = Date.now() + 120_000; Date.now() < end; await sleep(1_000)) {
    after = (await call(`${ws}/demo`, { token })).data;
    if (after.day > before.day) break;
  }
  check(
    'the demo market moves on by a day',
    started.status === 202 && after.day > before.day,
    after.clock,
  );
}

console.log(`Smoke test: ${BASE} (sockets: ${WS})\n`);
try {
  await pages();
  await seeded();
  const tokens = await logins();
  await session();
  const { data: me } = await call('/api/auth/me', { token: tokens.owner });
  const { workspaceId } = me.workspaces[0];
  const ws = `/api/workspaces/${workspaceId}`;
  await reports(tokens.viewer, ws);
  await experiments(tokens.analyst, ws);
  await budget(tokens.analyst, ws);
  await ask(tokens.viewer, ws);
  await purchase(tokens.viewer, workspaceId, ws);
  await rights(tokens, ws);
  if (args.includes('--skip-day')) await skipDay(tokens.analyst, ws);
} catch (error) {
  check('the run finished', false, error.stack);
} finally {
  for (const undo of cleanup.reverse()) {
    const { status } = await undo();
    check('cleaned up', status === 200, String(status));
  }
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
