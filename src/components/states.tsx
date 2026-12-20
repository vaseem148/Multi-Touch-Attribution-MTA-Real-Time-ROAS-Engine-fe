'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { InboxIcon, LockIcon, type LucideIcon, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useProblem } from '@/lib/errors';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl leading-8 font-semibold text-balance ltr:tracking-tight">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-pretty text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon = InboxIcon,
  title,
  body,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-empty
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-6 py-12 text-center',
        className,
      )}
    >
      <span className="grid size-11 place-items-center rounded-lg border bg-secondary/60">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <div>
        <p className="text-[15px] font-semibold">{title}</p>
        {body ? (
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
            {body}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  className,
}: {
  error?: unknown;
  onRetry?: () => void;
  className?: string;
}) {
  const t = useTranslations('common');
  const problem = useProblem();
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-4 rounded-xl border border-critical/30 bg-critical/5 px-6 py-10 text-center',
        className,
      )}
    >
      <TriangleAlertIcon className="size-5 text-critical" aria-hidden />
      <div>
        <p className="text-[15px] font-semibold">{t('errorTitle')}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          {error ? problem(error) : t('errorBody')}
        </p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t('retry')}
        </Button>
      ) : null}
    </div>
  );
}

/** One line under a form or a button that says what went wrong. */
export function Problem({ error, className }: { error: unknown; className?: string }) {
  const problem = useProblem();
  if (!error) return null;
  return (
    <p role="alert" className={cn('flex items-start gap-1.5 text-sm text-critical', className)}>
      <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {typeof error === 'string' ? error : problem(error)}
    </p>
  );
}

/** Why a control is missing or disabled: the role of the reader, or the demo data. */
export function Locked({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-start gap-1.5 text-[13px] text-muted-foreground', className)}>
      <LockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function LoadingBlock({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

/**
 * Loading skeleton, error with retry, or the data. While a new selection loads, the previous
 * result stays on screen, dimmed, so charts never collapse and jump. When reading it again fails,
 * the old numbers stay too, with a line that says so.
 */
export function QueryView<T>({
  query,
  children,
  loading,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  loading?: ReactNode;
}) {
  const t = useTranslations('common');
  if (query.isError && !query.data)
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.isPending || query.data === undefined) return <>{loading ?? <LoadingBlock />}</>;
  return (
    <div
      className={cn('transition-opacity duration-200', query.isPlaceholderData && 'opacity-60')}
      aria-busy={query.isPlaceholderData}
    >
      {query.isRefetchError ? (
        <p
          role="status"
          className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-[13px] text-warning"
        >
          {t('stale')}
          <button
            type="button"
            className="cursor-pointer font-medium underline underline-offset-4"
            onClick={() => void query.refetch()}
          >
            {t('retry')}
          </button>
        </p>
      ) : null}
      {children(query.data)}
    </div>
  );
}

/** Label over number, used for headline figures inside panels. */
export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="eyebrow">{label}</p>
      <p className="mt-1 text-xl leading-7 font-semibold">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
