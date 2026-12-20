'use client';

import { CheckIcon, CodeXmlIcon, CoinsIcon, type LucideIcon, ServerIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useTrackingHealth } from '@/lib/queries';
import { cn } from '@/lib/utils';

interface Step {
  key: 'visits' | 'orders' | 'spend';
  href: '/health#install' | '/health#server' | '/settings?tab=spend';
  icon: LucideIcon;
  done: boolean;
}

/**
 * What a page shows before a shop has sent anything: what will be here, and the three steps that
 * fill it. Steps that are done are ticked, so the rest is clear.
 */
export function NewShop({
  title,
  body,
  className,
}: {
  title: string;
  body: string;
  className?: string;
}) {
  const t = useTranslations('setup');
  const health = useTrackingHealth().data;
  const steps: Step[] = [
    {
      key: 'visits',
      href: '/health#install',
      icon: CodeXmlIcon,
      done: Boolean(health?.visits),
    },
    { key: 'orders', href: '/health#server', icon: ServerIcon, done: Boolean(health?.orders) },
    { key: 'spend', href: '/settings?tab=spend', icon: CoinsIcon, done: false },
  ];
  return (
    <section
      data-empty
      className={cn('rounded-xl border panel px-5 py-10 sm:px-10 sm:py-14', className)}
    >
      <div className="mx-auto max-w-3xl">
        <h2 className="text-xl font-semibold text-balance ltr:tracking-tight">{title}</h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {body}
        </p>
        <ol className="mt-7 grid grid-cols-1 gap-3 md:grid-cols-3">
          {steps.map(({ key, href, icon: Icon, done }, index) => (
            <li key={key}>
              <Link
                href={href}
                className="flex h-full flex-col rounded-xl border bg-background/60 p-4 transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70"
              >
                <span className="flex items-center justify-between">
                  <Icon className="size-5 text-money-text" aria-hidden />
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-good">
                      <CheckIcon className="size-3.5" aria-hidden />
                      {t('done')}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground" aria-hidden>
                      {index + 1}/3
                    </span>
                  )}
                </span>
                <span className="mt-3 text-sm font-semibold">{t(`${key}.title`)}</span>
                <span className="mt-1 text-[13px] leading-5 text-muted-foreground">
                  {t(`${key}.body`)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
