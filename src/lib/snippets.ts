// The code that a shop copies from the data health page. Each example is complete: it runs as it is,
// with the secret in the environment.

export interface SnippetInput {
  /** Where the API is reached, without a slash at the end. */
  origin: string;
  key: string;
}

// Calls that come before the script has loaded wait in a queue.
const QUEUE = [
  '  window.nisba = window.nisba || function () {',
  '    (nisba.q = nisba.q || []).push(arguments);',
  '  };',
];

/** The tag for every page. With `wait` it does nothing until the visitor has agreed. */
export const tagSnippet = ({ origin, key }: SnippetInput, wait: boolean) =>
  [
    '<script>',
    ...QUEUE,
    '</script>',
    `<script async src="${origin}/api/t.js"`,
    `  data-key="${key}"${wait ? '\n  data-consent="wait"' : ''}></script>`,
  ].join('\n');

export const CONSENT_SNIPPET = [
  'nisba("consent", true);   // agreed: this visit is recorded now',
  'nisba("consent", false);  // refused: nothing is stored or sent',
].join('\n');

export const IDENTIFY_SNIPPET = 'nisba("identify", { email: customer.email });';

export const thanksSnippet = (currency: string) =>
  [
    'nisba("order", {',
    '  id: order.number,',
    '  value: order.total,',
    `  currency: "${currency}",`,
    '});',
  ].join('\n');

export const SERVER_LANGUAGES = ['node', 'python', 'curl'] as const;
export type ServerLanguage = (typeof SERVER_LANGUAGES)[number];
export const LANGUAGE_NAMES: Record<ServerLanguage, string> = {
  node: 'Node.js',
  python: 'Python',
  curl: 'curl',
};

interface ServerInput extends SnippetInput {
  currency: string;
}

const node = ({ origin, key, currency }: ServerInput) => `import { createHmac } from 'node:crypto';

const body = JSON.stringify({
  orders: [
    {
      id: 'A-1001',
      placedAt: new Date().toISOString(),
      total: 249.5,
      currency: '${currency}',
      email: 'customer@example.com',
      consent: true,
    },
  ],
});
const timestamp = String(Math.floor(Date.now() / 1000));
const signature = createHmac('sha256', process.env.NISBA_SECRET)
  .update(timestamp + '.' + body)
  .digest('hex');

const response = await fetch('${origin}/api/s2s/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Nisba-Key': '${key}',
    'X-Nisba-Timestamp': timestamp,
    'X-Nisba-Signature': signature,
  },
  body,
});
console.log(response.status); // 202: stored`;

const python = ({ origin, key, currency }: ServerInput) => `import hashlib, hmac, json, os, time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

order = {
    "id": "A-1001",
    "placedAt": datetime.now(timezone.utc).isoformat(),
    "total": 249.5,
    "currency": "${currency}",
    "email": "customer@example.com",
    "consent": True,
}
body = json.dumps({"orders": [order]}).encode()
timestamp = str(int(time.time()))
signature = hmac.new(
    os.environ["NISBA_SECRET"].encode(),
    timestamp.encode() + b"." + body,
    hashlib.sha256,
).hexdigest()

request = Request(
    "${origin}/api/s2s/orders",
    data=body,
    headers={
        "Content-Type": "application/json",
        "X-Nisba-Key": "${key}",
        "X-Nisba-Timestamp": timestamp,
        "X-Nisba-Signature": signature,
    },
)
print(urlopen(request).status)  # 202: stored`;

const curl = ({ origin, key, currency }: ServerInput) => `NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
BODY='{"orders": [{
  "id": "A-1001",
  "placedAt": "'$NOW'",
  "total": 249.5,
  "currency": "${currency}",
  "email": "customer@example.com",
  "consent": true
}]}'
TIME=$(date +%s)
SIGNATURE=$(printf '%s.%s' "$TIME" "$BODY" \\
  | openssl dgst -sha256 -hmac "$NISBA_SECRET" | sed 's/^.* //')

curl "${origin}/api/s2s/orders" \\
  -H "Content-Type: application/json" \\
  -H "X-Nisba-Key: ${key}" \\
  -H "X-Nisba-Timestamp: $TIME" \\
  -H "X-Nisba-Signature: $SIGNATURE" \\
  --data-raw "$BODY"`;

/** One signed order: HMAC-SHA256 over "timestamp.body" with the secret of the key. */
export const serverSnippet: Record<ServerLanguage, (input: ServerInput) => string> = {
  node,
  python,
  curl,
};

export interface CodeToken {
  kind: 'plain' | 'text' | 'note';
  value: string;
}

// Strings come first, so the slashes of an address inside one do not start a comment.
const TOKENS = /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|((?:\/\/|# ).*)/g;

/** Strings and comments of a code example, so that it can be read at a glance. */
export function tokensOf(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    if (match.index > end) tokens.push({ kind: 'plain', value: code.slice(end, match.index) });
    tokens.push({ kind: match[1] ? 'text' : 'note', value: match[0] });
    end = match.index + match[0].length;
  }
  if (end < code.length) tokens.push({ kind: 'plain', value: code.slice(end) });
  return tokens;
}
