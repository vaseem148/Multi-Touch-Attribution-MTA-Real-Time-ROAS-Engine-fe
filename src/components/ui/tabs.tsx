'use client';

import { Tabs as TabsPrimitive } from 'radix-ui';
import { type ComponentProps, type KeyboardEvent, type ReactNode, useRef } from 'react';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('scrollbar-none flex items-center gap-5 overflow-x-auto border-b', className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        '-mb-px inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-t-sm border-b-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-inset data-[state=active]:border-money data-[state=active]:text-foreground [&_svg]:size-4',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn(
        'rounded-sm pt-5 outline-none focus-visible:ring-2 focus-visible:ring-ring/70',
        className,
      )}
      {...props}
    />
  );
}

export interface Choice<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

/**
 * Keyboard behaviour of a radio group: one stop for Tab, arrow keys move the choice. "Next" is to
 * the left in Arabic.
 */
export function useRadioKeys<T extends string>(
  options: readonly { value: T }[],
  value: T,
  onChange: (value: T) => void,
) {
  const group = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowRight: rtl, ArrowLeft: -rtl, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = options.findIndex((option) => option.value === value);
    const next = options[(at + step + options.length) % options.length];
    onChange(next.value);
    group.current
      ?.querySelector<HTMLElement>(`[role="radio"][data-value="${next.value}"]`)
      ?.focus();
  };
  return { ref: group, onKeyDown };
}

/** A small single-choice button group (grouping, language, chart or table). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: readonly Choice<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const keys = useRadioKeys(options, value, onChange);
  return (
    <div
      {...keys}
      role="radiogroup"
      aria-label={label}
      className={cn(
        'scrollbar-none inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md border bg-background/60 p-0.5',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === value ? 0 : -1}
          data-value={option.value}
          title={option.icon ? option.label : undefined}
          onClick={() => onChange(option.value)}
          className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[5px] px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70 aria-checked:bg-secondary aria-checked:text-foreground [&_svg]:size-3.5"
        >
          {option.icon}
          {option.icon ? <span className="sr-only">{option.label}</span> : option.label}
        </button>
      ))}
    </div>
  );
}
