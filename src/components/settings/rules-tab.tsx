'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, SplitIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { EmptyState, Locked, Problem, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { ChannelRule, Classified } from '@/lib/api/types';
import { useDebounced } from '@/lib/hooks/use-debounced';
import { useChannelRules, useWsMutation, wsKey } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import {
  decidingRule,
  type DraftRule,
  FIELDS,
  fromDraft,
  isComplete,
  move,
  OPS,
  sameRules,
  toDraft,
} from './rules';

const MOST_RULES = 100;

export function RulesTab() {
  const rules = useChannelRules();
  return (
    <QueryView query={rules}>
      {/* What was saved is the start of a new draft. */}
      {(saved) => <Editor key={JSON.stringify(saved)} saved={saved} />}
    </QueryView>
  );
}

function Editor({ saved }: { saved: ChannelRule[] }) {
  const t = useTranslations('settings.rules');
  const tc = useTranslations('common');
  const { workspaceId, isOwner } = useWorkspace();
  const [draft, setDraft] = useState(() => toDraft(saved));
  const [added, setAdded] = useState(0);
  const [link, setLink] = useState({ url: '', referrer: '' });
  const rules = fromDraft(draft);
  const complete = draft.every(isComplete);
  const changed = !sameRules(rules, saved);

  const test = useTest(link, rules.filter(isComplete));
  // The server only knows the rules with a text, so the place is looked up among all of them here.
  const decided =
    test.data?.why === 'rule' && link.url ? decidingRule(rules, test.data, link.url) : -1;

  const save = useWsMutation(
    (body: { rules: ChannelRule[] }) =>
      api(`/workspaces/${workspaceId}/channel-rules`, { method: 'PUT', body }),
    ['channel-rules'],
  );
  const update = (id: string, changes: Partial<ChannelRule>) =>
    setDraft(draft.map((rule) => (rule.id === id ? { ...rule, ...changes } : rule)));
  const add = () => {
    setAdded(added + 1);
    setDraft([
      ...draft,
      { id: `new-${added}`, field: 'utm_source', op: 'equals', value: '', channel: 'influencers' },
    ]);
  };

  return (
    <div className="grid grid-cols-1 gap-5">
      <Card>
        <CardHeader
          title={t('title')}
          note={t('note')}
          actions={changed ? <Badge tone="warning">{t('unsaved')}</Badge> : null}
        />
        <CardContent>
          {draft.length ? (
            <ol className="grid grid-cols-1 gap-2.5">
              {draft.map((rule, index) => (
                <RuleRow
                  key={rule.id}
                  rule={rule}
                  number={index + 1}
                  last={index === draft.length - 1}
                  decides={index === decided}
                  onChange={(changes) => update(rule.id, changes)}
                  onMove={(by) => setDraft(move(draft, index, by))}
                  onRemove={() => setDraft(draft.filter(({ id }) => id !== rule.id))}
                />
              ))}
            </ol>
          ) : (
            <EmptyState icon={SplitIcon} title={t('empty')} body={t('emptyBody')} />
          )}
          {isOwner ? (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                onClick={add}
                disabled={draft.length >= MOST_RULES}
                data-action="add-rule"
              >
                <PlusIcon aria-hidden />
                {t('add')}
              </Button>
              <Button
                disabled={!changed || !complete || save.isPending}
                onClick={() =>
                  save.mutate({ rules }, { onSuccess: () => toast.success(t('saved')) })
                }
                data-action="save-rules"
              >
                {t('save')}
              </Button>
              {changed ? (
                <Button variant="ghost" onClick={() => setDraft(toDraft(saved))}>
                  {t('discard')}
                </Button>
              ) : null}
              {complete ? null : (
                <p className="text-[13px] text-muted-foreground">{t('incomplete')}</p>
              )}
              <Problem error={save.error} />
            </div>
          ) : (
            <Locked className="mt-4">{tc('ownerOnly')}</Locked>
          )}
        </CardContent>
      </Card>
      <Tester link={link} onLink={setLink} test={test} decided={decided} />
    </div>
  );
}

function RuleRow({
  rule,
  number,
  last,
  decides,
  onChange,
  onMove,
  onRemove,
}: {
  rule: DraftRule;
  number: number;
  last: boolean;
  decides: boolean;
  onChange: (changes: Partial<ChannelRule>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const t = useTranslations('settings.rules');
  const name = useChannelName();
  const { catalog, isOwner } = useWorkspace();
  const channels = catalog.channels.filter(({ key }) => key !== 'unattributed');
  return (
    <li
      data-rule={number}
      className={cn(
        'rounded-lg border bg-background/50 p-3 transition-colors',
        decides && 'border-truth bg-truth-soft',
      )}
    >
      <fieldset
        disabled={!isOwner}
        className="grid grid-cols-2 items-center gap-2 xl:grid-cols-[1.5rem_minmax(0,1.3fr)_minmax(0,0.9fr)_minmax(0,1.2fr)_auto_minmax(0,1.2fr)_auto]"
      >
        <span
          aria-hidden
          className="hidden font-mono text-xs text-muted-foreground tabular xl:block"
        >
          {number}
        </span>
        <NativeSelect
          aria-label={t('fieldOf', { number })}
          value={rule.field}
          onChange={(event) => onChange({ field: event.target.value as ChannelRule['field'] })}
        >
          {FIELDS.map((field) => (
            <option key={field} value={field}>
              {t(`field.${field}`)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('opOf', { number })}
          value={rule.op}
          onChange={(event) => onChange({ op: event.target.value as ChannelRule['op'] })}
        >
          {OPS.map((op) => (
            <option key={op} value={op}>
              {t(`op.${op}`)}
            </option>
          ))}
        </NativeSelect>
        <Input
          aria-label={t('valueOf', { number })}
          value={rule.value}
          onChange={(event) => onChange({ value: event.target.value })}
          maxLength={120}
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          className="col-span-2 font-mono text-[13px] xl:col-span-1"
        />
        <span className="hidden text-[13px] text-muted-foreground xl:block">{t('then')}</span>
        <NativeSelect
          aria-label={t('channelOf', { number })}
          value={rule.channel}
          onChange={(event) => onChange({ channel: event.target.value })}
        >
          {channels.map(({ key }) => (
            <option key={key} value={key}>
              {name(key)}
            </option>
          ))}
        </NativeSelect>
        <span className="flex justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('up', { number })}
            disabled={number === 1}
            onClick={() => onMove(-1)}
          >
            <ArrowUpIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('down', { number })}
            disabled={last}
            onClick={() => onMove(1)}
          >
            <ArrowDownIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('remove', { number })}
            onClick={onRemove}
          >
            <XIcon aria-hidden />
          </Button>
        </span>
      </fieldset>
      {decides ? <p className="mt-2 text-xs font-medium text-truth-text">{t('decides')}</p> : null}
    </li>
  );
}

/** Asks the server about a link, with the rules as they stand on screen. */
function useTest(link: { url: string; referrer: string }, rules: ChannelRule[]) {
  const { workspaceId } = useWorkspace();
  const body = useDebounced(
    JSON.stringify({ url: link.url.trim(), referrer: link.referrer.trim(), rules }),
    300,
  );
  return useQuery({
    queryKey: wsKey(workspaceId, 'rule-test', body),
    queryFn: ({ signal }) =>
      api<Classified>(`/workspaces/${workspaceId}/channel-rules/test`, {
        method: 'POST',
        body: JSON.parse(body) as object,
        signal,
      }),
    placeholderData: keepPreviousData,
    enabled: link.url.trim() !== '',
  });
}

const SHOP = 'https://shop.example';
const EXAMPLES = {
  tiktok: {
    url: `${SHOP}/?utm_source=tiktok&utm_medium=paid_social&utm_campaign=eid_video`,
    referrer: '',
  },
  google: { url: `${SHOP}/oud?gclid=Cj0KCQiA`, referrer: 'https://www.google.com/' },
  newsletter: { url: `${SHOP}/?utm_source=newsletter&utm_medium=email`, referrer: '' },
  assistant: { url: `${SHOP}/gifts`, referrer: 'https://chatgpt.com/' },
  typed: { url: `${SHOP}/`, referrer: '' },
} as const;
const EXAMPLE_KEYS = ['tiktok', 'google', 'newsletter', 'assistant', 'typed'] as const;

function Tester({
  link,
  onLink,
  test,
  decided,
}: {
  link: { url: string; referrer: string };
  onLink: (link: { url: string; referrer: string }) => void;
  test: ReturnType<typeof useTest>;
  decided: number;
}) {
  const t = useTranslations('settings.rules.test');
  const id = useId();
  const seen = link.url.trim() ? test.data : undefined;
  const facts = seen
    ? ([
        ['source', seen.source],
        ['medium', seen.medium],
        ['campaign', seen.campaign],
        ['clickId', seen.clickId],
        ['site', seen.referrer],
      ] as const)
    : [];
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Field label={t('url')} htmlFor={`${id}url`}>
            <Input
              id={`${id}url`}
              value={link.url}
              onChange={(event) => onLink({ ...link, url: event.target.value })}
              maxLength={2000}
              dir="ltr"
              inputMode="url"
              spellCheck={false}
              autoComplete="off"
              placeholder={`${SHOP}/?utm_source=`}
              className="font-mono text-[13px]"
              data-input="link"
            />
          </Field>
          <Field label={t('referrer')} htmlFor={`${id}referrer`}>
            <Input
              id={`${id}referrer`}
              value={link.referrer}
              onChange={(event) => onLink({ ...link, referrer: event.target.value })}
              maxLength={2000}
              dir="ltr"
              inputMode="url"
              spellCheck={false}
              autoComplete="off"
              placeholder="https://"
              className="font-mono text-[13px]"
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="me-1 text-xs text-muted-foreground">{t('examples')}</span>
          {EXAMPLE_KEYS.map((key) => (
            <Button
              key={key}
              variant="outline"
              size="sm"
              onClick={() => onLink(EXAMPLES[key])}
              data-example={key}
            >
              {t(`example.${key}`)}
            </Button>
          ))}
        </div>
        <div
          aria-live="polite"
          data-result={seen?.channel}
          className={cn(
            'mt-4 min-h-24 rounded-lg border bg-background/60 p-4 transition-opacity',
            test.isPlaceholderData && 'opacity-60',
          )}
        >
          {test.error && link.url.trim() ? (
            <Problem error={test.error} />
          ) : seen ? (
            <>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-[13px] text-muted-foreground">{t('result')}</span>
                <ChannelLabel
                  channel={seen.channel}
                  size="lg"
                  className="text-base font-semibold"
                />
              </p>
              <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
                {decided >= 0 ? t('why.ruleNumber', { number: decided + 1 }) : t(`why.${seen.why}`)}
              </p>
              {facts.some(([, value]) => value) ? (
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t pt-3">
                  {facts.map(([key, value]) =>
                    value ? (
                      <div key={key} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                        <dd className="font-mono text-[13px] leading-5 raw-text">
                          <bdi dir="ltr">{value}</bdi>
                        </dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              ) : null}
            </>
          ) : (
            <p className="text-[13px] text-muted-foreground">{t('waiting')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
