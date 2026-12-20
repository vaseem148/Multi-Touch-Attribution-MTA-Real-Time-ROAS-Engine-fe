'use client';

import { RefreshCwIcon, UnplugIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/confirm';
import { Locked, Problem, QueryView } from '@/components/states';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Connector } from '@/lib/api/types';
import { useConnectors, useImports, useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { CsvImport } from './csv-import';

export function SpendTab() {
  return (
    <>
      <MetaCard />
      <CsvImport />
      <History />
    </>
  );
}

const TONES: Record<Connector['status'], Tone> = { new: 'info', ok: 'good', error: 'critical' };

function MetaCard() {
  const t = useTranslations('settings.spend.meta');
  const tc = useTranslations('common');
  const { workspace, isOwner } = useWorkspace();
  const connectors = useConnectors();
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent>
        {workspace.isSimulated ? (
          <Locked>{t('demo')}</Locked>
        ) : (
          <QueryView query={connectors}>
            {(list) => (
              <div className="grid grid-cols-1 gap-4">
                {list.length ? (
                  <ul className="divide-y rounded-lg border">
                    {list.map((connector) => (
                      <Account key={connector.id} connector={connector} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">{t('none')}</p>
                )}
                {isOwner ? <Connect /> : <Locked>{tc('ownerOnly')}</Locked>}
              </div>
            )}
          </QueryView>
        )}
      </CardContent>
    </Card>
  );
}

function Account({ connector }: { connector: Connector }) {
  const t = useTranslations('settings.spend.meta');
  const te = useTranslations('errors');
  const format = useFormat();
  const { canEdit, isOwner } = useWorkspace();
  const sync = useWsMutation(
    () => api(`/connectors/${connector.id}/sync`, { method: 'POST' }),
    ['connectors'],
  );
  const remove = useWsMutation(async () => {
    await api(`/connectors/${connector.id}`, { method: 'DELETE' });
    toast.success(t('disconnected'));
  }, ['connectors']);
  const campaigns = Number(connector.lastResult?.campaigns);
  const problem = connector.lastError as Parameters<typeof te>[0] | null;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 p-3.5" data-connector>
      <div className="min-w-0 flex-1 basis-60">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <bdi dir="ltr" className="font-mono text-[13px]">
            act_{connector.accountId}
          </bdi>
          <Badge tone={TONES[connector.status]}>{t(`status.${connector.status}`)}</Badge>
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs leading-5 text-muted-foreground">
          <span>
            {connector.lastSyncAt
              ? t('read', { when: format.dateTime(connector.lastSyncAt) })
              : t('unread')}
          </span>
          {Number.isFinite(campaigns) ? <span>{t('campaigns', { count: campaigns })}</span> : null}
          <span>{t('ends', { last4: connector.tokenLast4 })}</span>
        </p>
        {problem ? (
          <Problem
            error={te.has(problem) ? te(problem, { seconds: 1 }) : te('META_ERROR')}
            className="mt-1 text-[13px]"
          />
        ) : null}
        <Problem error={sync.error} className="mt-1 text-[13px]" />
      </div>
      {canEdit ? (
        <Button
          size="sm"
          variant="outline"
          disabled={sync.isPending}
          onClick={() => sync.mutate(undefined, { onSuccess: () => toast.success(t('syncing')) })}
        >
          <RefreshCwIcon aria-hidden />
          {t('sync')}
        </Button>
      ) : null}
      {isOwner ? (
        <ConfirmButton
          action="disconnect"
          size="sm"
          variant="ghost"
          confirmVariant="destructive"
          title={t('disconnectTitle')}
          body={<p>{t('disconnectBody')}</p>}
          confirm={t('disconnect')}
          onConfirm={() => remove.mutateAsync(undefined)}
        >
          <UnplugIcon aria-hidden />
          {t('disconnect')}
        </ConfirmButton>
      ) : null}
    </li>
  );
}

function Connect() {
  const t = useTranslations('settings.spend.meta');
  const id = useId();
  const { workspaceId } = useWorkspace();
  const [accountId, setAccountId] = useState('');
  const [token, setToken] = useState('');
  const bad = accountId.trim() !== '' && !/^(act_)?\d+$/.test(accountId.trim());
  const connect = useWsMutation(
    (body: { accountId: string; token: string }) =>
      api<Connector>(`/workspaces/${workspaceId}/connectors`, { method: 'POST', body }),
    ['connectors'],
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (bad) return;
    connect.mutate(
      { accountId: accountId.trim(), token: token.trim() },
      {
        onSuccess: () => {
          toast.success(t('connected'));
          setAccountId('');
        },
        // It was sent, so the page has no more use for it.
        onSettled: () => setToken(''),
      },
    );
  };
  return (
    <form
      onSubmit={submit}
      data-form="meta"
      className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2"
    >
      <Field
        label={t('account')}
        htmlFor={`${id}account`}
        hint={t('accountHint')}
        error={bad ? t('accountBad') : undefined}
      >
        <Input
          id={`${id}account`}
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
          required
          maxLength={40}
          dir="ltr"
          aria-invalid={bad}
          autoComplete="off"
          className="font-mono text-[13px]"
        />
      </Field>
      <Field label={t('token')} htmlFor={`${id}token`} hint={t('tokenHint')}>
        <Input
          id={`${id}token`}
          type="password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          required
          minLength={20}
          maxLength={1000}
          dir="ltr"
          autoComplete="off"
          className="font-mono text-[13px]"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={connect.isPending || bad} data-action="connect-meta">
          {connect.isPending ? t('connecting') : t('connect')}
        </Button>
        <Problem error={connect.error} />
      </div>
    </form>
  );
}

function History() {
  const t = useTranslations('settings.spend.history');
  const common = useTranslations('common');
  const tc = useTranslations('settings.spend.csv');
  const format = useFormat();
  const imports = useImports();
  // Nothing to show is the normal case, and the card above already says how to start.
  if (!imports.data?.length) return null;
  return (
    <Card>
      <CardHeader title={t('title')} />
      <CardContent className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="py-2 pe-4 text-start font-medium">{t('file')}</th>
              <th className="py-2 pe-4 text-start font-medium">{t('days')}</th>
              <th className="py-2 pe-4 text-end font-medium">{tc('campaigns')}</th>
              <th className="py-2 pe-4 text-end font-medium">{tc('spend')}</th>
              <th className="py-2 text-end font-medium">{t('when')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {imports.data.map((item) => (
              <tr key={item.id}>
                <td className="max-w-52 truncate py-2.5 pe-4 font-medium" title={item.filename}>
                  <bdi>{item.filename}</bdi>
                </td>
                <td className="py-2.5 pe-4 whitespace-nowrap text-muted-foreground">
                  {common('period', format.period({ first: item.firstAt, last: item.lastAt }))}
                </td>
                <td className="py-2.5 pe-4 text-end tabular">{format.number(item.campaigns)}</td>
                <td className="py-2.5 pe-4 text-end tabular">{format.money(item.spend)}</td>
                <td className="py-2.5 text-end whitespace-nowrap text-muted-foreground">
                  {format.dateTime(item.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
