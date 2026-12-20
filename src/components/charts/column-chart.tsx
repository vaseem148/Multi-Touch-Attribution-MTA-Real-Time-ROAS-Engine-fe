'use client';

import { cn } from '@/lib/utils';

export interface Column {
  key: string;
  label: string;
  value: number;
  text: string;
  /** Instead of the colour of the chart, for a column that is not the subject. */
  color?: string;
}

/** A handful of ordered groups as columns, each with its value on top. */
export function ColumnChart({
  columns,
  label,
  color = 'var(--money)',
  height = 148,
  className,
}: {
  columns: readonly Column[];
  label: string;
  color?: string;
  height?: number;
  className?: string;
}) {
  const most = Math.max(...columns.map((column) => column.value), 0);
  return (
    <ul aria-label={label} className={cn('flex items-start gap-1.5 sm:gap-2.5', className)}>
      {columns.map((column) => (
        <li key={column.key} className="flex min-w-0 flex-1 flex-col items-center">
          <span className="mb-1.5 text-xs leading-4 font-medium tabular">{column.text}</span>
          <span
            className="flex w-full items-end justify-center border-b border-axis"
            style={{ height }}
          >
            <span
              aria-hidden
              className="w-full max-w-10 rounded-t-[4px]"
              style={{
                height: `${most > 0 ? (column.value / most) * 100 : 0}%`,
                minHeight: column.value > 0 ? 2 : 0,
                background: column.color ?? color,
              }}
            />
          </span>
          <span className="mt-1.5 w-full text-center text-xs leading-4 text-balance text-muted-foreground">
            {column.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
