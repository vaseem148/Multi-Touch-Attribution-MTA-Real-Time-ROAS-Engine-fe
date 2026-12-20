'use client';

import { ChevronRightIcon, CircleCheckIcon, CircleDashedIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useId, useState } from 'react';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Label, Switch } from '@/components/ui/label';
import { Segmented } from '@/components/ui/tabs';
import { Link } from '@/i18n/navigation';
import type { ApiKey } from '@/lib/api/types';
import { SITE_URL } from '@/lib/config';
import { useKeys } from '@/lib/queries';
import {
  CONSENT_SNIPPET,
  IDENTIFY_SNIPPET,
  LANGUAGE_NAMES,
  SERVER_LANGUAGES,
  type ServerLanguage,
  serverSnippet,
  tagSnippet,
  thanksSnippet,
} from '@/lib/snippets';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { CodeBlock } from './code-block';

/** Stands in the code where the reader's key belongs, until it is known. */
const PLACEHOLDER = { public: 'nb_pub_…', secret: 'nb_key_…' } as const;

const ANCHOR = 'scroll-mt-28 lg:scroll-mt-20';

function useKey(kind: ApiKey['kind']) {
  const { canEdit } = useWorkspace();
  const keys = useKeys();
  const key = keys.data?.find((item) => item.kind === kind && !item.revokedAt);
  return {
    key,
    code: key?.publicId ?? PLACEHOLDER[kind],
    missing: canEdit && keys.isSuccess && !key,
    error: keys.isError ? keys.error : null,
    hidden: !canEdit,
  };
}

/** Whether a step already works: something has arrived from it. */
function Progress({ done, children }: { done: boolean; children: ReactNode }) {
  const Icon = done ? CircleCheckIcon : CircleDashedIcon;
  return (
    <p
      role="status"
      className={cn(
        'flex items-center gap-1.5 text-[13px] font-medium',
        done ? 'text-good' : 'text-muted-foreground',
      )}
    >
      <Icon className={cn('size-4', !done && 'motion-safe:animate-pulse')} aria-hidden />
      {children}
    </p>
  );
}

function Snippet({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[13px] font-medium">{title}</h3>
      {hint ? <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p> : null}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** The tag for every page, with the public key of this shop already in it. */
export function InstallCard({ working }: { working: boolean }) {
  const t = useTranslations('health.install');
  const th = useTranslations('health');
  const { workspace } = useWorkspace();
  const { code, missing, hidden, error } = useKey('public');
  const [wait, setWait] = useState(false);
  const id = useId();
  return (
    <Card id="install" className={ANCHOR}>
      <CardHeader
        title={t('title')}
        note={t('note')}
        actions={<Progress done={working}>{t(working ? 'works' : 'waiting')}</Progress>}
      />
      <CardContent className="grid grid-cols-1 gap-5">
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-start gap-3">
            <Switch
              id={id}
              checked={wait}
              onCheckedChange={setWait}
              data-action="consent"
              aria-describedby={`${id}-hint`}
            />
            <div>
              <Label htmlFor={id} className="text-[13px] leading-5">
                {t('consent')}
              </Label>
              <p id={`${id}-hint`} className="text-[13px] leading-5 text-muted-foreground">
                {t('consentHint')}
              </p>
            </div>
          </div>
          <CodeBlock
            name="tag"
            label={t('title')}
            code={tagSnippet({ origin: SITE_URL, key: code }, wait)}
          />
          {hidden ? <Locked>{th('hidden')}</Locked> : null}
          {missing ? <Locked>{t('noKey')}</Locked> : null}
          <Problem error={error} />
        </div>
        {wait ? (
          <Snippet title={t('agree')}>
            <CodeBlock name="consent" label={t('agree')} code={CONSENT_SNIPPET} />
          </Snippet>
        ) : null}
        <Snippet title={t('identify')} hint={t('identifyHint')}>
          <CodeBlock name="identify" label={t('identify')} code={IDENTIFY_SNIPPET} />
        </Snippet>
        <Snippet title={t('thanks')}>
          <CodeBlock name="thanks" label={t('thanks')} code={thanksSnippet(workspace.currency)} />
        </Snippet>
      </CardContent>
    </Card>
  );
}

const FIELDS = ['email', 'phone', 'deviceId', 'consent', 'firstOrder'] as const;

/** A complete, signed request. It runs as it is, with the secret in the environment. */
export function ServerCard({ working }: { working: boolean }) {
  const t = useTranslations('health.server');
  const { workspace, isOwner } = useWorkspace();
  const { key, code, missing } = useKey('secret');
  const [language, setLanguage] = useState<ServerLanguage>('node');
  return (
    <Card id="server" className={ANCHOR}>
      <CardHeader
        title={t('title')}
        note={t('note')}
        actions={<Progress done={working}>{t(working ? 'works' : 'waiting')}</Progress>}
      />
      <CardContent className="grid grid-cols-1 gap-4">
        <div>
          <Segmented
            label={t('language')}
            value={language}
            onChange={setLanguage}
            options={SERVER_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          />
        </div>
        <CodeBlock
          name="server"
          label={`${t('title')}, ${LANGUAGE_NAMES[language]}`}
          code={serverSnippet[language]({
            origin: SITE_URL,
            key: code,
            currency: workspace.currency,
          })}
          className="[&>pre]:max-h-96"
        />
        <div className="text-[13px] leading-5 text-pretty text-muted-foreground">
          {key ? (
            <p>
              {t('key', { name: key.name, last4: key.last4 ?? '' })} {t('secret')}
            </p>
          ) : null}
          {missing ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed px-3 py-2.5">
              <span>
                {t('noKey')} {isOwner ? null : t('askOwner')}
              </span>
              {isOwner ? (
                <Button asChild size="sm" variant="outline">
                  <Link href="/settings?tab=keys">{t('create')}</Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        <details className="group rounded-lg border">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/70 [&::-webkit-details-marker]:hidden">
            <ChevronRightIcon
              className="size-4 text-muted-foreground transition-transform group-open:rotate-90 rtl:-scale-x-100"
              aria-hidden
            />
            {t('fields')}
          </summary>
          <dl className="divide-y border-t px-3 text-[13px] leading-5">
            {FIELDS.map((field) => (
              <div key={field} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-2">
                <dt>
                  <code dir="ltr" className="font-mono text-xs">
                    {field}
                  </code>
                </dt>
                <dd className="text-muted-foreground">{t(`field.${field}`)}</dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="text-[13px] leading-5 text-pretty text-muted-foreground">{t('refunds')}</p>
      </CardContent>
    </Card>
  );
}
