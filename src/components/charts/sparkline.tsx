import { areaPath, linearScale, linePath } from '@/lib/charts/scale';
import { cn } from '@/lib/utils';

const WIDTH = 120;
const HEIGHT = 32;

/** A word-sized trend line; the number it belongs to is always printed next to it. */
export function Sparkline({
  values,
  color,
  className,
}: {
  values: readonly number[];
  color: string;
  className?: string;
}) {
  const max = Math.max(...values, 0);
  if (values.length < 2 || max <= 0) return <span className={cn('block h-8', className)} />;
  const x = linearScale([0, values.length - 1], [1, WIDTH - 1]);
  const y = linearScale([0, max], [HEIGHT - 2, 3]);
  const points = values.map((value, index) => ({ x: x(index), y: y(Math.max(0, value)) }));
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn('h-8 w-full', className)}
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d={areaPath(
          points,
          points.map((p) => ({ x: p.x, y: HEIGHT - 2 })),
        )}
        fill={color}
        opacity={0.12}
      />
      <path
        d={linePath(points)}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
