'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface BarRow {
  key: string;
  label: ReactNode;
  value: number;
  /** The printed value. */
  text: string;
  hint?: ReactNode;
  color?: string;
  /** Outline instead of a fill: something claimed, not counted. */
  outline?: boolean;
}

/**
 * Horizontal bars with their names before and their numbers after them. The numbers are printed, so
 * the list reads the same without seeing the bars.
 */
export function BarList({
  rows,
  max,
  label,
  size = 'md',
  mark,
  className,
}: {
  rows: readonly BarRow[];
  max?: number;
  label: string;
  size?: 'sm' | 'md';
  /** A reference value, drawn through every bar. */
  mark?: number;
  className?: string;
}) {
  const most = max ?? Math.max(...rows.map((row) => row.value), 0);
  const width = (value: number) =>
    `${most > 0 ? Math.max(0, Math.min(1, value / most)) * 100 : 0}%`;
  return (
    <ul
      aria-label={label}
      className={cn(
        'grid grid-cols-[minmax(0,auto)_minmax(2.5rem,1fr)_auto] items-center gap-x-3',
        size === 'sm' ? 'gap-y-1.5' : 'gap-y-2.5',
        className,
      )}
    >
      {rows.map((row) => (
        <li key={row.key} className="col-span-3 grid grid-cols-subgrid items-center text-sm">
          <span className="min-w-0 truncate">{row.label}</span>
          <span className={cn('relative block', size === 'sm' ? 'h-2' : 'h-3')} aria-hidden>
            <span className="absolute inset-0 rounded-e-[4px] bg-secondary/60" />
            <span
              className={cn(
                'absolute inset-y-0 start-0 rounded-e-[4px] transition-[width] duration-500',
                row.outline && 'border-[1.5px] border-claim bg-transparent',
              )}
              style={{
                width: width(row.value),
                minWidth: row.value > 0 ? 3 : 0,
                background: row.outline ? undefined : (row.color ?? 'var(--money)'),
              }}
            />
            {mark !== undefined ? (
              <span
                className="absolute -inset-y-1 w-px bg-foreground/70"
                style={{ insetInlineStart: width(mark) }}
              />
            ) : null}
          </span>
          <span className="text-end font-medium whitespace-nowrap tabular">
            {row.text}
            {row.hint ? (
              <span className="ms-2 text-xs font-normal text-muted-foreground">{row.hint}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
