'use client';

import { ArrowUpRightIcon, CheckIcon, MinusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { ConfirmButton } from '@/components/confirm';
import { Locked } from '@/components/states';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Erased } from '@/lib/api/types';
import { useWsMutation } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

const NOBODY = { email: '', phone: '', customerId: '' };

export function PrivacyTab() {
  const t = useTranslations('settings.privacy');
  const tc = useTranslations('common');
  const { workspace, isOwner } = useWorkspace();
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="grid grid-cols-1 gap-5">
        {isOwner ? <EraseForm /> : <Locked>{tc('ownerOnly')}</Locked>}
        {isOwner && workspace.isSimulated ? (
          <p className="text-[13px] leading-5 text-muted-foreground">
            {t('demo')}{' '}
            <Link
              href="/shop"
              target="_blank"
              prefetch={false}
              className="inline-flex items-center gap-0.5 font-medium text-truth-text underline-offset-4 hover:underline"
            >
              {t('openShop')}
              <ArrowUpRightIcon className="size-3.5 rtl:-scale-x-100" aria-hidden />
            </Link>
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 border-t pt-5 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold">{t('gone')}</h3>
            <ul className="mt-2 grid gap-2 text-[13px] leading-5 text-muted-foreground">
              {(['ids', 'devices', 'events'] as const).map((item) => (
                <li key={item} className="flex gap-2">
                  <MinusIcon className="mt-1 size-3 shrink-0 text-critical" aria-hidden />
                  {t(`goneItems.${item}`)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">{t('stays')}</h3>
            <ul className="mt-2 grid gap-2 text-[13px] leading-5 text-muted-foreground">
              {(['orders', 'credit'] as const).map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckIcon className="mt-1 size-3 shrink-0 text-good" aria-hidden />
                  {t(`staysItems.${item}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EraseForm() {
  const t = useTranslations('settings.privacy');
  const id = useId();
  const { workspaceId } = useWorkspace();
  const [who, setWho] = useState(NOBODY);
  const given = Object.entries(who).filter(([, value]) => value.trim());
  const erase = useWsMutation(async () => {
    const body = Object.fromEntries(given.map(([key, value]) => [key, value.trim()]));
    const result = await api<Erased>(`/workspaces/${workspaceId}/privacy/erase`, {
      method: 'POST',
      body,
    });
    setWho(NOBODY);
    return result;
  });
  const set = (key: keyof typeof NOBODY) => ({
    id: `${id}${key}`,
    value: who[key],
    onChange: (event: { target: { value: string } }) => {
      erase.reset();
      setWho({ ...who, [key]: event.target.value });
    },
    dir: 'ltr',
    autoComplete: 'off',
  });
  const result = erase.data;
  return (
    <div data-form="erase">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label={t('email')} htmlFor={`${id}email`}>
          <Input {...set('email')} type="email" maxLength={254} />
        </Field>
        <Field label={t('phone')} htmlFor={`${id}phone`} hint={t('phoneHint')}>
          <Input {...set('phone')} type="tel" maxLength={40} />
        </Field>
        <Field label={t('customer')} htmlFor={`${id}customerId`} hint={t('customerHint')}>
          <Input {...set('customerId')} maxLength={120} />
        </Field>
      </div>
      <ConfirmButton
        action="erase"
        variant="destructive"
        confirmVariant="destructive"
        disabled={!given.length}
        title={t('confirmTitle')}
        body={
          <>
            <ul className="grid gap-0.5 font-medium text-foreground">
              {given.map(([key, value]) => (
                <li key={key} className="raw-text">
                  <bdi dir="ltr">{value.trim()}</bdi>
                </li>
              ))}
            </ul>
            <p>{t('confirmBody')}</p>
          </>
        }
        confirm={t('confirm')}
        onConfirm={() => erase.mutateAsync(undefined)}
        className="mt-4"
      >
        {t('submit')}
      </ConfirmButton>
      <div aria-live="polite">
        {result ? (
          <div
            data-erased={result.found}
            className={cn(
              'mt-4 animate-rise rounded-lg border p-4',
              result.found ? 'border-good/25 bg-good/10' : 'bg-secondary/40',
            )}
          >
            <p className="text-sm font-semibold">{result.found ? t('found') : t('missing')}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
              {result.found
                ? t('foundBody', { visits: result.visits, orders: result.orders })
                : t('missingBody')}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
