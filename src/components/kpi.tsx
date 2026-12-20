'use client';

import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { changeOf } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/** Which way is good news for a number. Spend, for one, is neither. */
export type Good = 'up' | 'down' | 'neither';

/** A change with its direction as an arrow and as a sign, so it does not depend on colour. */
export function Change({
  value,
  good = 'up',
  className,
}: {
  value: number | null;
  good?: Good;
  className?: string;
}) {
  const format = useFormat();
  if (value === null) return null;
  const flat = Math.abs(value) < 0.005;
  const Icon = flat ? ArrowRightIcon : value > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  const tone =
    flat || good === 'neither'
      ? 'text-muted-foreground'
      : value > 0 === (good === 'up')
        ? 'text-good'
        : 'text-critical';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[13px] leading-5 font-medium tabular',
        tone,
        className,
      )}
    >
      <Icon className="size-3.5 rtl:-scale-x-100" aria-hidden />
      {format.change(value)}
    </span>
  );
}

/** A headline number, how it changed, and what it is compared with. */
export function Kpi({
  label,
  value,
  now,
  previous,
  good,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  /** The formatted number. */
  value: string;
  now?: number | null;
  previous?: number | null;
  good?: Good;
  hint?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <p className="truncate text-[13px] leading-5 text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[26px] leading-9 font-semibold ltr:tracking-tight">{value}</p>
      <p className="flex flex-wrap items-center gap-x-2 text-xs leading-5 text-muted-foreground">
        <Change value={changeOf(now ?? null, previous ?? null)} good={good} />
        {hint}
      </p>
      {children}
    </div>
  );
}
