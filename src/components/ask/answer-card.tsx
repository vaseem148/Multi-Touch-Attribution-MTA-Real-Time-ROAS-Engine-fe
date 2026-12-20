'use client';

import { ArrowRightIcon, ListChecksIcon, SparklesIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { badgeVariants } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import { Link } from '@/i18n/navigation';
import type { Answer } from '@/lib/api/types';
import { linkOf } from '@/lib/ask';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { FactsChart } from './facts-chart';

const PAGES = ['overview', 'attribution', 'campaigns', 'budget', 'health'] as const;

/** One answer with its numbers, who understood the question, and the page that shows more. */
export function AnswerCard({ answer }: { answer: Answer }) {
  const t = useTranslations('ask');
  const tc = useTranslations('common');
  const tm = useTranslations('models.name');
  const format = useFormat();
  const unknown = answer.intent === 'unknown';
  const page = PAGES.find((item) => item === answer.page);
  const link = linkOf(answer);
  const byAi = answer.source === 'ai';
  const Icon = byAi ? SparklesIcon : ListChecksIcon;
  const hint = t(byAi ? 'source.aiHint' : 'source.rulesHint');
  return (
    <Card data-answer={answer.intent} data-source={answer.source}>
      <div className="px-4 pt-4 pb-5 sm:px-5">
        {/* Both can be in another language than the page. */}
        <p dir="auto" className="text-start text-[13px] raw-text text-muted-foreground">
          {answer.question}
        </p>
        {unknown ? <h2 className="mt-2 text-lg font-semibold">{t('unknownTitle')}</h2> : null}
        <p
          dir="auto"
          className={cn(
            'text-pretty raw-text',
            unknown ? 'mt-1 text-sm text-muted-foreground' : 'mt-2 text-lg leading-7 font-medium',
          )}
        >
          {answer.answer}
        </p>
        <FactsChart answer={answer} className="mt-5 border-t pt-5" />
      </div>
      {unknown ? null : (
        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <Tooltip content={hint}>
            <span
              tabIndex={0}
              className={cn(
                badgeVariants({ tone: byAi ? 'truth' : 'neutral' }),
                'outline-none focus-visible:ring-2 focus-visible:ring-ring/70',
              )}
            >
              <Icon aria-hidden />
              {t(byAi ? 'source.ai' : 'source.rules')}
              <span className="sr-only">. {hint}</span>
            </span>
          </Tooltip>
          <span>{tc('period', format.period(answer.period))}</span>
          <span>{t('model', { model: tm(answer.model as 'calibrated') })}</span>
          {link && page ? (
            <Button asChild size="sm" variant="outline" className="sm:ms-auto">
              <Link href={link} data-action="open-page">
                {t(`open.${page}`)}
                <ArrowRightIcon className="rtl:-scale-x-100" aria-hidden />
              </Link>
            </Button>
          ) : null}
        </footer>
      )}
    </Card>
  );
}
