'use client';

import { ChartSplineIcon, Table2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Segmented } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface TableData {
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
}

/** Switches a chart to its numbers and back. */
export function useChartView() {
  const t = useTranslations('charts');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const toggle = (
    <Segmented
      label={t('view')}
      value={view}
      onChange={setView}
      options={[
        { value: 'chart', label: t('chart'), icon: <ChartSplineIcon aria-hidden /> },
        { value: 'table', label: t('table'), icon: <Table2Icon aria-hidden /> },
      ]}
    />
  );
  return { view, toggle } as const;
}

/**
 * A panel with a chart and its table twin: every number a chart shows can also be read, copied and
 * reached by a screen reader as a plain table.
 */
export function ChartFrame({
  title,
  note,
  actions,
  table,
  children,
  footer,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  table: () => TableData;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const { view, toggle } = useChartView();
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader
        title={title}
        note={note}
        actions={
          <>
            {actions}
            {toggle}
          </>
        }
      />
      <CardContent className="flex flex-1 flex-col">
        <div className="flex-1">{view === 'chart' ? children : <DataTable data={table()} />}</div>
        {footer ? (
          <div className="mt-4 border-t pt-3 text-[13px] leading-5 text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function DataTable({ data, className }: { data: TableData; className?: string }) {
  return (
    <div
      className={cn('max-h-96 scrollbar-thin overflow-auto rounded-md border', className)}
      tabIndex={0}
      role="region"
      aria-label={data.head.join(', ')}
    >
      <table className="w-full text-xs">
        <thead className="sticky top-0 z-10 bg-secondary text-secondary-foreground">
          <tr>
            {data.head.map((cell, index) => (
              <th
                key={`${cell}-${index}`}
                scope="col"
                className={cn(
                  'px-3 py-2 font-medium whitespace-nowrap',
                  index ? 'text-end' : 'text-start',
                )}
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, index) =>
                index ? (
                  <td key={index} className="px-3 py-1.5 text-end whitespace-nowrap tabular">
                    {cell}
                  </td>
                ) : (
                  <th
                    key={index}
                    scope="row"
                    className="px-3 py-1.5 text-start font-medium whitespace-nowrap"
                  >
                    {cell}
                  </th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface LegendItem {
  key: string;
  label: string;
  color: string;
  shape?: 'area' | 'line' | 'dash';
}

function Swatch({ color, shape = 'line' }: Pick<LegendItem, 'color' | 'shape'>) {
  return shape === 'area' ? (
    <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden />
  ) : (
    <svg viewBox="0 0 16 4" className="h-1 w-4 shrink-0" aria-hidden>
      <path
        d="M1 2H15"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={shape === 'dash' ? '3 4' : undefined}
      />
    </svg>
  );
}

export function Legend({ items, className }: { items: readonly LegendItem[]; className?: string }) {
  return (
    <ul className={cn('mb-3 flex flex-wrap gap-x-5 gap-y-1.5', className)}>
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-2 text-xs text-muted-foreground">
          <Swatch color={item.color} shape={item.shape} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Hover card that follows the crosshair and flips side near the edge. */
export function ChartTooltip({
  x,
  width,
  title,
  children,
  dir,
}: {
  x: number;
  width: number;
  title: ReactNode;
  children: ReactNode;
  dir: 'ltr' | 'rtl';
}) {
  const style = x < width / 2 ? { left: x + 12 } : { right: width - x + 12 };
  return (
    <div
      dir={dir}
      role="status"
      style={style}
      className="pointer-events-none absolute top-1 z-20 max-w-72 min-w-40 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-xl shadow-black/25"
    >
      <p className="mb-1.5 font-semibold">{title}</p>
      {children}
    </div>
  );
}

export function TooltipRow({
  sign,
  label,
  value,
  hint,
}: {
  sign?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2 py-0.5">
      {sign}
      <span className="truncate text-muted-foreground">{label}</span>
      <span className="ms-auto ps-4 font-semibold whitespace-nowrap tabular">{value}</span>
      {hint ? <span className="text-muted-foreground tabular">{hint}</span> : null}
    </li>
  );
}

export const LineKey = ({ color, shape }: Pick<LegendItem, 'color' | 'shape'>) => (
  <Swatch color={color} shape={shape} />
);
