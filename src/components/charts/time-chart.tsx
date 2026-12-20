'use client';

import { useLocale } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, type ReactNode, useState } from 'react';
import { directionOf } from '@/i18n/routing';
import {
  areaPath,
  columnPath,
  gappedPath,
  keepApart,
  labelEvery,
  linearScale,
  niceTicks,
  type Point,
  spreadApart,
  tickDigits,
} from '@/lib/charts/scale';
import { useWidth } from '@/lib/hooks/use-width';
import { cn } from '@/lib/utils';
import { ChartTooltip, LineKey, TooltipRow } from './chart-frame';
import { ChartText, textWidth } from './chart-text';

export interface TimeSeries {
  key: string;
  label: string;
  color: string;
  values: readonly (number | null)[];
  shape?: 'line' | 'area' | 'columns';
  dashed?: boolean;
  /** Context, not subject: drawn thinner and without a label at its end. */
  quiet?: boolean;
}

export interface TimePoint {
  key: string;
  /** Full name of the moment, for the tooltip. */
  title: string;
  /** Short name, for the axis. */
  label: string;
}

export interface TimeBand {
  from: number;
  to: number;
  label: string;
  color: string;
}

const TOP = 10;
const BOTTOM = 26;

/**
 * Lines, areas and columns over time on one axis, with a crosshair that reads every series at once
 * (pointer or arrow keys). Time always runs left to right, in Arabic too.
 */
export function TimeChart({
  points,
  series,
  format,
  axis = format,
  label,
  height = 240,
  fromZero = true,
  whole = false,
  range,
  bands = [],
  rule,
  endLabels = false,
  axisGap = 64,
  extra,
  className,
}: {
  points: readonly TimePoint[];
  series: readonly TimeSeries[];
  format: (value: number) => string;
  /** Prints a value on the axis; `digits` are the decimals that its steps need. */
  axis?: (value: number, digits: number) => string;
  label: string;
  height?: number;
  fromZero?: boolean;
  /** Counts: ticks at whole numbers only. */
  whole?: boolean;
  /** An uncertainty band around one of the series. */
  range?: { low: readonly (number | null)[]; high: readonly (number | null)[]; color: string };
  bands?: readonly TimeBand[];
  /** A reference line. Its name stands at the start unless the lines begin there. */
  rule?: { value: number; label: string; side?: 'left' | 'right' };
  endLabels?: boolean;
  axisGap?: number;
  /** More lines for the tooltip of a point. */
  extra?: (index: number) => ReactNode;
  className?: string;
}) {
  const locale = useLocale();
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);

  const known = [
    ...series.flatMap((item) => item.values),
    ...(range ? [...range.low, ...range.high] : []),
    rule?.value ?? null,
  ].filter((value): value is number => value !== null && Number.isFinite(value));
  const low = Math.min(...(known.length ? known : [0]), fromZero ? 0 : Infinity);
  const high = Math.max(...(known.length ? known : [1]), fromZero ? 0 : -Infinity);
  const ticks = niceTicks(low, high, height < 180 ? 3 : 4, whole);

  const digits = tickDigits(ticks);
  const left = Math.ceil(Math.max(...ticks.map((tick) => textWidth(axis(tick, digits))))) + 12;
  const named = endLabels && width > 480 ? series.filter((item) => !item.quiet) : [];
  const right = named.length
    ? Math.ceil(Math.max(...named.map((item) => textWidth(item.label, 11.5)))) + 16
    : 10;
  const plotWidth = Math.max(0, width - left - right);
  const plotHeight = height - TOP - BOTTOM;
  const bottom = TOP + plotHeight;
  const y = linearScale([ticks[0], ticks.at(-1) ?? 1], [bottom, TOP]);
  const columns = series.some((item) => item.shape === 'columns');
  const band = points.length ? plotWidth / points.length : 0;
  const x = (index: number) =>
    columns
      ? left + band * (index + 0.5)
      : left + (points.length > 1 ? (plotWidth * index) / (points.length - 1) : plotWidth / 2);
  // Labels at the edges move inwards, which can bring the last two too close together.
  const names = labelEvery(points.length, plotWidth, axisGap).map((index) => {
    const size = textWidth(points[index].label);
    const centre = Math.min(width - size / 2 - 1, Math.max(size / 2 + 1, x(index)));
    return { point: points[index], centre, size };
  });
  const fits = keepApart(
    names.map((name) => name.centre),
    names.map((name) => name.size),
  );
  const edge = (index: number) => (columns ? left + band * index : x(index));
  const base = y(Math.max(ticks[0], Math.min(0, ticks.at(-1) ?? 0)));
  const at = (values: readonly (number | null)[]) =>
    values.map((value, index): Point | null =>
      value === null ? null : { x: x(index), y: y(value) },
    );

  const ends = named.map((item) => {
    const last = item.values.findLastIndex((value) => value !== null);
    return y(item.values[last] ?? 0);
  });
  const endY = spreadApart(ends, 15, TOP + 4, bottom);

  const locate = (event: PointerEvent<SVGSVGElement>) => {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left - left;
    const index = columns
      ? Math.floor(px / (band || 1))
      : Math.round((px / (plotWidth || 1)) * (points.length - 1));
    setActive(Math.min(points.length - 1, Math.max(0, index)));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((current) =>
        current === null
          ? points.length - 1
          : Math.min(points.length - 1, Math.max(0, current + step)),
      );
    } else if (event.key === 'Escape') setActive(null);
  };
  const shown = active !== null && active < points.length ? active : null;

  return (
    <div
      ref={ref}
      dir="ltr"
      className={cn(
        'relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/70',
        className,
      )}
      style={{ height }}
      tabIndex={0}
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      {width > 0 && points.length ? (
        <svg
          width={width}
          height={height}
          onPointerMove={locate}
          onPointerDown={locate}
          onPointerLeave={() => setActive(null)}
          aria-hidden
        >
          {bands.map((item) => (
            <g key={`${item.from}-${item.label}`}>
              <rect
                x={edge(item.from)}
                y={TOP}
                width={Math.max(2, edge(item.to) - edge(item.from))}
                height={plotHeight}
                fill={item.color}
                opacity={0.1}
              />
              <path
                d={`M${edge(item.from)},${TOP}V${bottom}`}
                stroke={item.color}
                strokeWidth={1}
                opacity={0.7}
              />
              <ChartText x={edge(item.from) + 6} y={TOP + 12} className="fill-foreground">
                {item.label}
              </ChartText>
            </g>
          ))}
          {ticks.map((tick) => (
            <g key={tick}>
              <path
                d={`M${left},${y(tick)}H${width - right}`}
                stroke={tick === 0 ? 'var(--axis)' : 'var(--grid)'}
              />
              <ChartText anchor="right" x={left - 8} y={y(tick)} dy="0.32em">
                {axis(tick, digits)}
              </ChartText>
            </g>
          ))}
          {names.map(({ point, centre }, index) =>
            fits[index] ? (
              <ChartText key={point.key} anchor="center" x={centre} y={height - 7}>
                {point.label}
              </ChartText>
            ) : null,
          )}
          {columns && shown !== null ? (
            <rect
              x={edge(shown)}
              y={TOP}
              width={band}
              height={plotHeight}
              className="fill-foreground/6"
            />
          ) : null}
          {range ? (
            <path
              d={areaPath(
                at(range.high).filter((p): p is Point => p !== null),
                at(range.low).filter((p): p is Point => p !== null),
              )}
              fill={range.color}
              opacity={0.16}
            />
          ) : null}
          {series.map((item) => {
            const line = at(item.values);
            const solid = line.filter((p): p is Point => p !== null);
            if (item.shape === 'columns') {
              const size = Math.min(24, Math.max(2, band - 2));
              return (
                <g key={item.key} fill={item.color}>
                  {line.map((point, index) =>
                    point && Math.abs(base - point.y) > 0.2 ? (
                      <path
                        key={points[index].key}
                        d={columnPath(point.x - size / 2, point.y, size, base - point.y, 3)}
                      />
                    ) : null,
                  )}
                </g>
              );
            }
            return (
              <g key={item.key}>
                {item.shape === 'area' ? (
                  <path
                    d={areaPath(
                      solid,
                      solid.map((p) => ({ x: p.x, y: base })),
                    )}
                    fill={item.color}
                    opacity={0.1}
                  />
                ) : null}
                <path
                  d={gappedPath(line)}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={item.quiet ? 1.5 : 2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={item.dashed ? '2 5' : undefined}
                />
              </g>
            );
          })}
          {rule ? (
            <g>
              <path
                d={`M${left},${y(rule.value)}H${width - right}`}
                className="stroke-muted-foreground"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <ChartText
                x={rule.side === 'right' ? width - right - 2 : left + 6}
                y={y(rule.value) - 6}
                anchor={rule.side === 'right' ? 'right' : 'left'}
                className="fill-foreground"
              >
                {rule.label}
              </ChartText>
            </g>
          ) : null}
          {named.map((item, index) => (
            <ChartText
              key={item.key}
              x={width - right + 8}
              y={endY[index]}
              dy="0.32em"
              className="fill-foreground text-[11.5px]"
            >
              {item.label}
            </ChartText>
          ))}
          {shown !== null ? (
            <g>
              {columns ? null : (
                <path d={`M${x(shown)},${TOP}V${bottom}`} className="stroke-foreground/50" />
              )}
              {series.map((item) => {
                const value = item.values[shown];
                if (value === null || item.shape === 'columns') return null;
                return (
                  <circle
                    key={item.key}
                    cx={x(shown)}
                    cy={y(value)}
                    r={4}
                    fill={item.color}
                    stroke="var(--card)"
                    strokeWidth={2}
                  />
                );
              })}
            </g>
          ) : null}
        </svg>
      ) : null}
      {shown !== null ? (
        <ChartTooltip
          x={x(shown)}
          width={width}
          title={points[shown].title}
          dir={directionOf(locale)}
        >
          <ul>
            {series.map((item) => {
              const value = item.values[shown];
              return value === null ? null : (
                <TooltipRow
                  key={item.key}
                  sign={
                    <LineKey
                      color={item.color}
                      shape={item.dashed ? 'dash' : item.shape === 'columns' ? 'area' : 'line'}
                    />
                  }
                  label={item.label}
                  value={format(value)}
                />
              );
            })}
            {rule ? <TooltipRow label={rule.label} value={null} /> : null}
          </ul>
          {extra?.(shown)}
        </ChartTooltip>
      ) : null}
    </div>
  );
}
