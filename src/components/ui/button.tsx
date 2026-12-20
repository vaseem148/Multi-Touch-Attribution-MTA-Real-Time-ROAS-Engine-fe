import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground not-disabled:hover:bg-primary/88',
        money:
          'bg-money-strong font-semibold text-money-ink shadow-[inset_0_1px_0_rgb(255_255_255/35%)] not-disabled:hover:bg-money-strong/88',
        destructive: 'border border-critical/40 text-critical not-disabled:hover:bg-critical/10',
        outline: 'border border-input bg-card not-disabled:hover:bg-secondary',
        secondary: 'bg-secondary text-secondary-foreground not-disabled:hover:bg-secondary/70',
        ghost:
          'text-muted-foreground not-disabled:hover:bg-secondary not-disabled:hover:text-foreground',
        link: 'h-auto rounded-none px-0 text-truth-text underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-3.5',
        sm: 'h-8 px-2.5 text-xs [&_svg:not([class*="size-"])]:size-3.5',
        lg: 'h-11 px-5',
        icon: 'size-9',
        'icon-sm': 'size-8 [&_svg:not([class*="size-"])]:size-3.5',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
