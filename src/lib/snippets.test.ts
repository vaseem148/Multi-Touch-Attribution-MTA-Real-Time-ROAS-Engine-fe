import { describe, expect, it } from 'vitest';
import { SERVER_LANGUAGES, serverSnippet, tagSnippet, tokensOf } from './snippets';

const input = { origin: 'https://shop.example', key: 'nb_pub_1', currency: 'AED' };

describe('snippets', () => {
  it('waits for consent only when the shop asks for it', () => {
    expect(tagSnippet(input, true)).toContain('data-consent="wait"');
    expect(tagSnippet(input, false)).not.toContain('data-consent');
    expect(tagSnippet(input, false)).toContain('src="https://shop.example/api/t.js"');
  });

  it.each(SERVER_LANGUAGES)('%s: has the key and the currency, and never a secret', (language) => {
    const code = serverSnippet[language](input);
    expect(code).toContain('nb_pub_1');
    expect(code).toContain('AED');
    expect(code).toContain('NISBA_SECRET');
    expect(code).not.toContain('nb_sec_');
  });
});

describe('tokensOf', () => {
  it('loses nothing', () => {
    for (const language of SERVER_LANGUAGES) {
      const code = serverSnippet[language](input);
      const joined = tokensOf(code)
        .map((token) => token.value)
        .join('');
      expect(joined).toBe(code);
    }
  });

  it('does not take the address inside a string for a comment', () => {
    expect(tokensOf("fetch('https://a.example'); // go")).toEqual([
      { kind: 'plain', value: 'fetch(' },
      { kind: 'text', value: "'https://a.example'" },
      { kind: 'plain', value: '); ' },
      { kind: 'note', value: '// go' },
    ]);
  });
});
