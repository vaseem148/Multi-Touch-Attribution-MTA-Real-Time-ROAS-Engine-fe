import { cn } from '@/lib/utils';

/**
 * The signs of every chart in Nisba. Gold disc: money as the calibrated model credits it. Filled ice
 * diamond: measured by an experiment. Open ice diamond: the truth, which only a simulated market
 * knows. Outlined square: what a platform claims. Thin stroke: one click model.
 */
export type MarkKind = 'money' | 'measured' | 'truth' | 'claim' | 'click';

const diamond = (x: number, y: number, r: number) =>
  `M${x},${y - r}L${x + r},${y}L${x},${y + r}L${x - r},${y}Z`;

export function MarkGlyph({
  kind,
  x,
  y,
  r = 5,
  surface = 'var(--card)',
}: {
  kind: MarkKind;
  x: number;
  y: number;
  r?: number;
  surface?: string;
}) {
  switch (kind) {
    case 'money':
      return <circle cx={x} cy={y} r={r} fill="var(--money)" stroke={surface} strokeWidth={2} />;
    case 'measured':
      return (
        <path
          d={diamond(x, y, r + 1.5)}
          fill="var(--truth)"
          stroke={surface}
          strokeWidth={2}
          strokeLinejoin="round"
          paintOrder="stroke"
        />
      );
    case 'truth':
      return (
        <path
          d={diamond(x, y, r + 0.5)}
          fill={surface}
          stroke="var(--truth)"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    case 'claim':
      return (
        <rect
          x={x - r + 0.5}
          y={y - r + 0.5}
          width={2 * r - 1}
          height={2 * r - 1}
          rx={1.5}
          fill={surface}
          stroke="var(--claim)"
          strokeWidth={1.75}
        />
      );
    case 'click':
      return (
        <rect x={x - 1} y={y - r - 2} width={2} height={2 * r + 4} rx={1} fill="var(--click)" />
      );
  }
}

/** The same sign in a legend, a tooltip or a button. */
export function Mark({
  kind,
  className,
  surface = 'transparent',
}: {
  kind: MarkKind;
  className?: string;
  surface?: string;
}) {
  return (
    <svg viewBox="0 0 16 16" className={cn('size-4 shrink-0', className)} aria-hidden>
      <MarkGlyph kind={kind} x={8} y={8} r={4.5} surface={surface} />
    </svg>
  );
}

export function MarkLegend({
  items,
  className,
}: {
  items: readonly { kind: MarkKind; label: string }[];
  className?: string;
}) {
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-1.5', className)}>
      {items.map((item) => (
        <li
          key={`${item.kind}-${item.label}`}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Mark kind={item.kind} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
