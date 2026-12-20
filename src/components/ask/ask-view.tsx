'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { NewShop } from '@/components/new-shop';
import { PageHeader, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api/client';
import type { Answer } from '@/lib/api/types';
import { languageOf, QUESTION_MAX, QUESTION_MIN } from '@/lib/ask';
import { useTrackingHealth } from '@/lib/queries';
import { useFilters } from '@/lib/use-filters';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { AnswerCard } from './answer-card';

const EXAMPLES = [
  'ranking',
  'why_change',
  'claims',
  'budget',
  'channel',
  'compare',
  'summary',
  'forecast',
] as const;

type Entry = Answer & { id: number };
const KEPT = 20;

export function AskView() {
  const t = useTranslations('ask');
  const health = useTrackingHealth();
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {health.isPending ? (
        <div className="grid gap-4" aria-busy="true">
          <Skeleton className="h-19 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : health.data?.lastEventAt === null ? (
        <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
      ) : (
        <AskPage />
      )}
    </>
  );
}

/** Questions and answers of this visit. They stay while the reader looks at other pages. */
function useAnswers() {
  const client = useQueryClient();
  const { workspaceId } = useWorkspace();
  const { model } = useFilters();
  const queryKey = ['ask', workspaceId];
  const { data: answers } = useQuery<Entry[]>({
    queryKey,
    queryFn: () => [],
    enabled: false,
    initialData: [],
    gcTime: Infinity,
  });
  const ask = useMutation({
    mutationFn: (question: string) =>
      api<Answer>(`/workspaces/${workspaceId}/ask`, {
        method: 'POST',
        body: { question, locale: languageOf(question), model },
      }),
    onSuccess: (answer) =>
      client.setQueryData<Entry[]>(queryKey, (old = []) =>
        [{ ...answer, id: (old[0]?.id ?? 0) + 1 }, ...old].slice(0, KEPT),
      ),
  });
  return { answers, ask, clear: () => client.setQueryData<Entry[]>(queryKey, []) };
}

function AskPage() {
  const t = useTranslations('ask');
  const { answers, ask, clear } = useAnswers();
  const [question, setQuestion] = useState('');
  const { isPending } = ask;
  const send = (text: string) => {
    const asked = text.trim();
    if (asked.length < QUESTION_MIN || isPending) return;
    setQuestion(asked);
    ask.mutate(asked, { onSuccess: () => setQuestion('') });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(question);
  };
  const started = answers.length > 0 || isPending;
  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="p-3 sm:p-4">
        <form onSubmit={submit} className="flex items-center gap-2">
          <Input
            aria-label={t('field')}
            placeholder={t('placeholder')}
            // An empty field follows the page; a written question brings its own direction.
            dir={question ? 'auto' : undefined}
            value={question}
            maxLength={QUESTION_MAX}
            onChange={(event) => setQuestion(event.target.value)}
            name="question"
            autoComplete="off"
            enterKeyHint="send"
            className="h-11 px-3.5 text-[15px]"
          />
          <Button
            type="submit"
            variant="money"
            size="lg"
            className="h-11 shrink-0"
            disabled={isPending || question.trim().length < QUESTION_MIN}
          >
            <ArrowUpIcon aria-hidden />
            {t('send')}
          </Button>
        </form>
        <Problem error={ask.error} className="mt-2.5" />
      </Card>

      <div
        className={cn(
          'grid grid-cols-1 items-start gap-4',
          started && 'xl:grid-cols-[minmax(0,1fr)_19rem]',
        )}
      >
        {started ? (
          <div className="grid min-w-0 grid-cols-1 gap-4" aria-live="polite">
            {isPending ? <Waiting question={ask.variables} /> : null}
            {answers.map((answer) => (
              <AnswerCard key={answer.id} answer={answer} />
            ))}
          </div>
        ) : null}
        <section aria-label={t('examples')} className="min-w-0">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">{t(started ? 'examples' : 'try')}</h2>
            {answers.length ? (
              <Button variant="ghost" size="sm" data-action="clear" onClick={clear}>
                {t('clear')}
              </Button>
            ) : null}
          </div>
          <ul
            className={cn(
              'grid grid-cols-1 gap-2 sm:grid-cols-2',
              started ? 'xl:grid-cols-1' : 'gap-3 xl:grid-cols-4',
            )}
          >
            {EXAMPLES.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  data-example={key}
                  disabled={isPending}
                  onClick={() => send(t(`question.${key}`))}
                  className={cn(
                    'flex h-full w-full cursor-pointer flex-col rounded-xl border panel px-4 py-3 text-start transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-default disabled:opacity-60',
                    !started && 'py-4',
                  )}
                >
                  <span className="block eyebrow">{t(`kind.${key}`)}</span>
                  <span
                    className={cn(
                      'mt-1 block text-pretty',
                      started ? 'text-[13px] leading-5' : 'text-sm leading-6 font-medium',
                    )}
                  >
                    {t(`question.${key}`)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Waiting({ question }: { question: string | undefined }) {
  const t = useTranslations('ask');
  return (
    <Card className="px-4 py-4 sm:px-5" aria-busy="true">
      <p dir="auto" className="text-start text-[13px] raw-text text-muted-foreground">
        {question}
      </p>
      <p className="sr-only">{t('asking')}</p>
      <Skeleton className="mt-3 h-6 w-4/5" />
      <Skeleton className="mt-5 h-32" />
    </Card>
  );
}
