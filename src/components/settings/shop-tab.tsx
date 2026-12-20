'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { toast } from 'sonner';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Model, Workspace } from '@/lib/api/types';
import { useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

interface Changes {
  name: string;
  siteUrl: string;
  defaultModel: string;
  targetRoas: number;
}

export function ShopTab() {
  const t = useTranslations('settings.shop');
  const tm = useTranslations('models');
  const tc = useTranslations('common');
  const id = useId();
  const format = useFormat();
  const queryClient = useQueryClient();
  const { workspace, workspaceId, isOwner, models } = useWorkspace();
  const [name, setName] = useState(workspace.name);
  const [siteUrl, setSiteUrl] = useState(workspace.siteUrl ?? '');
  const [model, setModel] = useState(workspace.defaultModel as Model);
  const [target, setTarget] = useState(String(workspace.targetRoas));
  const badUrl = siteUrl.trim() !== '' && !/^https?:\/\/[^\s/]+/i.test(siteUrl.trim());

  const save = useWsMutation((body: Changes) =>
    api<Workspace>(`/workspaces/${workspaceId}`, { method: 'PATCH', body }),
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (badUrl) return;
    save.mutate(
      {
        name: name.trim(),
        siteUrl: siteUrl.trim(),
        defaultModel: model,
        targetRoas: Number(target),
      },
      {
        onSuccess: () => {
          toast.success(t('saved'));
          // The name also stands in the menu with all shops.
          void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
      },
    );
  };

  return (
    <>
      <Card>
        <CardHeader title={t('title')} note={t('note')} />
        <CardContent>
          <form onSubmit={submit} data-form="shop">
            <fieldset disabled={!isOwner} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t('name')} htmlFor={`${id}name`}>
                <Input
                  id={`${id}name`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  dir="auto"
                />
              </Field>
              <Field
                label={t('siteUrl')}
                htmlFor={`${id}url`}
                hint={t('siteUrlHint')}
                error={badUrl ? t('siteUrlBad') : undefined}
              >
                <Input
                  id={`${id}url`}
                  value={siteUrl}
                  onChange={(event) => setSiteUrl(event.target.value)}
                  inputMode="url"
                  placeholder="https://"
                  dir="ltr"
                  aria-invalid={badUrl}
                />
              </Field>
              <Field label={t('defaultModel')} htmlFor={`${id}model`} hint={tm(`how.${model}`)}>
                <NativeSelect
                  id={`${id}model`}
                  value={model}
                  onChange={(event) => setModel(event.target.value as Model)}
                >
                  {models.map((option) => (
                    <option key={option} value={option}>
                      {tm(`name.${option}`)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                label={t('targetRoas')}
                htmlFor={`${id}target`}
                hint={t('targetRoasHint', { one: format.money(1) })}
              >
                <Input
                  id={`${id}target`}
                  type="number"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  min={0.1}
                  max={100}
                  step={0.1}
                  required
                  className="max-w-32 tabular"
                />
              </Field>
            </fieldset>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {isOwner ? (
                <Button type="submit" disabled={save.isPending || badUrl} data-action="save-shop">
                  {t('save')}
                </Button>
              ) : (
                <Locked>{tc('ownerOnly')}</Locked>
              )}
              <Problem error={save.error} />
            </div>
          </form>
        </CardContent>
      </Card>
      <Fixed />
    </>
  );
}

/** What was chosen when the shop was created and cannot be changed any more. */
function Fixed() {
  const t = useTranslations('settings.shop');
  const { workspace } = useWorkspace();
  const hours = workspace.utcOffsetMinutes / 60;
  const facts: { label: string; value: ReactNode }[] = [
    { label: t('currency'), value: workspace.currency },
    {
      label: t('timezone'),
      value: <bdi dir="ltr">{`UTC${hours < 0 ? '-' : '+'}${Math.abs(hours)}`}</bdi>,
    },
    { label: t('lookback'), value: t('lookbackValue', { count: workspace.lookbackDays }) },
    { label: t('halfLife'), value: t('halfLifeValue', { count: workspace.halfLifeDays }) },
  ];
  return (
    <Card>
      <CardHeader title={t('fixedTitle')} note={t('fixedNote')} />
      <CardContent>
        <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-4 border-t py-2.5 text-sm"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-end font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
