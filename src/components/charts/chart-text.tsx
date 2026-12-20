'use client';

import { useLocale } from 'next-intl';
import type { ComponentProps } from 'react';
import { directionOf } from '@/i18n/routing';
import { cn } from '@/lib/utils';

/**
 * Text in a chart. Charts are drawn left to right in both languages, but an Arabic label still has
 * to read right to left, and then SVG swaps the meaning of "start" and "end". `anchor` is the side
 * of the text that sits at `x`, whatever the language.
 */
export function ChartText({
  anchor = 'left',
  className,
  ...props
}: Omit<ComponentProps<'text'>, 'textAnchor' | 'direction'> & {
  anchor?: 'left' | 'center' | 'right';
}) {
  const direction = directionOf(useLocale());
  const textAnchor =
    anchor === 'center'
      ? 'middle'
      : (anchor === 'left') === (direction === 'ltr')
        ? 'start'
        : 'end';
  return (
    <text
      direction={direction}
      textAnchor={textAnchor}
      className={cn('fill-muted-foreground text-[11px] tabular', className)}
      {...props}
    />
  );
}

/** Rough width of a label, to leave room for it before it is drawn. */
export const textWidth = (text: string, size = 11) =>
  [...text.replace(/[\u200e\u200f]/g, '')].length * size * 0.58;
