import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn('min-w-0 rounded-xl border panel text-card-foreground', className)}
      {...props}
    />
  );
}

/** Panel header: title and note at the start, controls at the end. */
export function CardHeader({
  title,
  note,
  actions,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5 px-4 pt-4 pb-3 sm:px-5',
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-[15px] leading-6 font-semibold">{title}</h2>
        {note ? (
          <p className="mt-0.5 max-w-3xl text-[13px] leading-5 text-pretty text-muted-foreground">
            {note}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1.5">{actions}</div>
      ) : null}
    </header>
  );
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('px-4 pb-4 sm:px-5 sm:pb-5', className)} {...props} />;
}
