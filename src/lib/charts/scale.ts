// Small, dependency-free chart maths: scales, ticks and path builders for the SVG charts.
export interface Scale {
  (value: number): number;
  invert(pixel: number): number;
}

export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  const scale = ((value: number) => r0 + ((value - d0) / span) * (r1 - r0)) as Scale;
  scale.invert = (pixel) => d0 + ((pixel - r0) / (r1 - r0 || 1)) * span;
  return scale;
}

const BASES = [1, 2, 2.5, 5, 10];
const clean = (value: number) => Number(value.toPrecision(12));

/**
 * Round ticks that enclose `min` to `max`, such as [−2, 0, 2, 4] or [0, 0.5, 1]. The first and last
 * tick are the ends of the axis. `whole` keeps the steps at whole numbers, for counts.
 */
export function niceTicks(min: number, max: number, count = 4, whole = false): number[] {
  const low = Math.min(min, max);
  const high = low === Math.max(min, max) ? low + 1 : Math.max(min, max);
  const rough = Math.max((high - low) / Math.max(1, count), whole ? 1 : Number.MIN_VALUE);
  const power = 10 ** Math.floor(Math.log10(rough) + 1e-12);
  const usable = whole && power < 10 ? BASES.filter((base) => Number.isInteger(base)) : BASES;
  const step = (usable.find((base) => base * power >= rough * (1 - 1e-9)) ?? 10) * power;
  const first = Math.floor(low / step + 1e-9);
  const last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, index) => clean((first + index) * step));
}

/** The decimals that the steps of an axis need: two for 0.25, one for 0.5 or 2.5, none for 20. */
export function tickDigits(ticks: readonly number[]): number {
  if (ticks.length < 2) return 0;
  const [, decimals = ''] = String(clean(Math.abs(ticks[1] - ticks[0]))).split('.');
  return decimals.length;
}

/**
 * Which of `count` evenly spaced positions get a label, when labels need `minGap` pixels. The last
 * one is always labelled, because it is the day a reader looks for first.
 */
export function labelEvery(count: number, width: number, minGap: number): number[] {
  if (count <= 1) return count ? [0] : [];
  const every = Math.max(1, Math.ceil(minGap / (width / (count - 1))));
  const picked: number[] = [];
  for (let index = count - 1; index >= 0; index -= every) picked.unshift(index);
  return picked;
}

/**
 * Labels that would touch the one after them are left out. The last one always stays. Both arrays
 * are in pixels, from left to right.
 */
export function keepApart(
  centres: readonly number[],
  widths: readonly number[],
  gap = 10,
): boolean[] {
  const kept = centres.map(() => false);
  let edge = Infinity;
  for (let index = centres.length - 1; index >= 0; index -= 1) {
    const half = widths[index] / 2;
    if (centres[index] + half + gap > edge) continue;
    kept[index] = true;
    edge = centres[index] - half;
  }
  return kept;
}

const round = (value: number) => Math.round(value * 100) / 100;

export interface Point {
  x: number;
  y: number;
}

export const linePath = (points: readonly Point[]): string =>
  points.map((p, i) => `${i ? 'L' : 'M'}${round(p.x)},${round(p.y)}`).join('');

/** A line with holes: null values end one stroke and start the next. */
export function gappedPath(points: readonly (Point | null)[]): string {
  let open = false;
  return points
    .map((point) => {
      if (!point) {
        open = false;
        return '';
      }
      const command = open ? 'L' : 'M';
      open = true;
      return `${command}${round(point.x)},${round(point.y)}`;
    })
    .join('');
}

export function areaPath(upper: readonly Point[], lower: readonly Point[]): string {
  if (!upper.length) return '';
  const back = [...lower].reverse().map((p) => `L${round(p.x)},${round(p.y)}`);
  return `${linePath(upper)}${back.join('')}Z`;
}

/** A column with rounded top corners (the data end) and a square base. */
export function columnPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.max(0, Math.min(radius, width / 2, height));
  return (
    `M${round(x)},${round(y + height)}V${round(y + r)}` +
    `Q${round(x)},${round(y)} ${round(x + r)},${round(y)}` +
    `H${round(x + width - r)}Q${round(x + width)},${round(y)} ${round(x + width)},${round(y + r)}` +
    `V${round(y + height)}Z`
  );
}

/** A smooth horizontal ribbon between two vertical spans: the shape of every flow in the river. */
export function ribbonPath(
  from: { x: number; top: number; bottom: number },
  to: { x: number; top: number; bottom: number },
): string {
  const middle = round((from.x + to.x) / 2);
  const [x0, x1] = [round(from.x), round(to.x)];
  return (
    `M${x0},${round(from.top)}C${middle},${round(from.top)} ${middle},${round(to.top)} ${x1},${round(to.top)}` +
    `V${round(to.bottom)}C${middle},${round(to.bottom)} ${middle},${round(from.bottom)} ${x0},${round(from.bottom)}Z`
  );
}

/** The centre line of a ribbon, for dots that travel along it. */
export function flowPath(from: Point, to: Point): string {
  const middle = round((from.x + to.x) / 2);
  return (
    `M${round(from.x)},${round(from.y)}` +
    `C${middle},${round(from.y)} ${middle},${round(to.y)} ${round(to.x)},${round(to.y)}`
  );
}

/**
 * Moves sorted positions apart until they are `gap` from each other, keeping them as close as
 * possible to where they belong and inside `min` to `max`. Used for labels at the end of lines.
 */
export function spreadApart(
  positions: readonly number[],
  gap: number,
  min: number,
  max: number,
): number[] {
  const order = positions.map((_, index) => index).sort((a, b) => positions[a] - positions[b]);
  const placed = order.map((index) => positions[index]);
  for (let i = 1; i < placed.length; i += 1) placed[i] = Math.max(placed[i], placed[i - 1] + gap);
  const overflow = Math.max(0, (placed.at(-1) ?? max) - max);
  if (overflow) {
    placed[placed.length - 1] = max;
    for (let i = placed.length - 2; i >= 0; i -= 1)
      placed[i] = Math.min(placed[i], placed[i + 1] - gap);
  }
  if (placed.length && placed[0] < min) {
    placed[0] = min;
    for (let i = 1; i < placed.length; i += 1) placed[i] = Math.max(placed[i], placed[i - 1] + gap);
  }
  const out = new Array<number>(positions.length);
  order.forEach((index, i) => {
    out[index] = placed[i];
  });
  return out;
}
