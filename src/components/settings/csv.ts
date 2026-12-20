/** Gulf currencies with an official fixed rate, and the dollar. The Kuwaiti dinar has none. */
export const CURRENCIES = ['AED', 'SAR', 'QAR', 'BHD', 'OMR', 'KWD', 'USD'] as const;

export const convertible = (from: string, to: string) =>
  from === to || (from !== 'KWD' && to !== 'KWD');

/** Excel writes UTF-16 with a mark at the start, or the Windows code page for Arabic. */
export function decodeCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1256').decode(bytes);
  }
}

/** Lines with something in them, without the header. */
export const lineCount = (content: string) =>
  Math.max(0, content.split(/\r\n|\n|\r/).filter((line) => line.trim()).length - 1);

type LineProblem =
  | { key: 'number' | 'range' | 'date' | 'dateRange'; value: string }
  | { key: 'campaign' | 'counts' | 'currency' | 'other' };

const WITH_VALUE = [
  { start: 'not a number: ', key: 'number' },
  { start: 'out of range: ', key: 'range' },
  { start: 'not a date: ', key: 'date' },
  { start: 'the date is out of range: ', key: 'dateRange' },
] as const;

/** The API explains a wrong line in English. This says which explanation it is. */
export function lineProblem(message: string): LineProblem {
  const found = WITH_VALUE.find(({ start }) => message.startsWith(start));
  if (found) return { key: found.key, value: message.slice(found.start.length) };
  if (message.includes('campaign is empty')) return { key: 'campaign' };
  if (message.startsWith('too many')) return { key: 'counts' };
  if (message.startsWith('No fixed rate')) return { key: 'currency' };
  return { key: 'other' };
}

/** Three days of two campaigns, up to the day before `now`, to see how an import works. */
export function exampleCsv(now: number): string {
  const days = [3, 2, 1].map((ago) => new Date(now - ago * 86_400_000).toISOString().slice(0, 10));
  return [
    'Day,Campaign,Cost,Impressions,Clicks',
    ...days.flatMap((day, index) => [
      `${day},Brand search,${(210.5 + 14 * index).toFixed(2)},${3100 + 120 * index},${240 + 9 * index}`,
      `${day},Shopping gifts,${(530 - 25 * index).toFixed(2)},${18200 - 400 * index},${390 - 12 * index}`,
    ]),
  ].join('\n');
}
