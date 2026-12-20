import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import ar from '../../messages/ar.json';
import en from '../../messages/en.json';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [child, text] of leaves(value, path)) out.set(child, text);
  }
  return out;
}

/** Names of the tags in a message, such as <password></password>. */
const tags = (text: string) => [...text.matchAll(/<(\w+)>/g)].map((match) => match[1] ?? '');

/** Argument names of an ICU message. Plural branches ("one {...}") are text, not arguments. */
const placeholders = (text: string) =>
  new Set(
    [
      ...text.replace(/(=\d+|zero|one|two|few|many|other)\s*\{/g, '(').matchAll(/\{(\w+)\s*[,}]/g),
    ].map((match) => match[1] ?? ''),
  );

describe('message catalogs', () => {
  const english = leaves(en as Tree);
  const arabic = leaves(ar as Tree);

  it('has every English key in Arabic and nothing extra', () => {
    expect([...arabic.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('keeps the same ICU arguments in both languages', () => {
    for (const [key, text] of english) {
      expect(placeholders(arabic.get(key) ?? ''), key).toEqual(placeholders(text));
    }
  });

  it('is really translated: no Arabic text was left in English', () => {
    // Bare placeholders and field names such as utm_source are the same in both languages.
    const same = [...english].filter(([key, text]) => arabic.get(key) === text).map(([key]) => key);
    const words = (key: string) => (english.get(key) ?? '').replace(/\{\w+\}|[a-z]+_[a-z_]+/g, '');
    expect(same.filter((key) => /[a-z]{3}/i.test(words(key)))).toEqual([]);
  });

  it('keeps the voice of the product: no exclamation marks, em dashes or emojis', () => {
    const loud = [...english, ...arabic].filter(([, text]) =>
      /[!\u2014]|\p{Extended_Pictographic}/u.test(text),
    );
    expect(loud).toEqual([]);
  });

  it.each([
    ['en', en],
    ['ar', ar],
  ] as const)('formats every %s message, for every plural form', (locale, messages) => {
    const { markup } = createTranslator({
      locale,
      messages: messages as Tree,
      onError: (error) => {
        throw error;
      },
    }) as unknown as { markup: (key: string, values: Record<string, unknown>) => string };
    for (const [key, text] of leaves(messages as Tree)) {
      for (const amount of [0, 1, 2, 3, 11, 24, 72, 168]) {
        const values = Object.fromEntries<unknown>([
          ...[...placeholders(text)].map((name) => [name, amount] as const),
          ...tags(text).map((name) => [name, (inside: string) => inside] as const),
        ]);
        expect(markup(key, values), key).not.toMatch(/[{}<>]/);
      }
    }
  });
});
