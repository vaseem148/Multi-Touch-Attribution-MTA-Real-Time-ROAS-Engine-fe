'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { toast } from 'sonner';
import { ALERT_ICONS } from '@/components/layout/alerts-menu';
import { Locked, Problem, QueryView } from '@/components/states';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Switch } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { AlertRule } from '@/lib/api/types';
import { useAlertRules, useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

const FACTORS = [2, 3, 5, 10];
const DROPS = [0.2, 0.35, 0.5, 0.7];

export function AlertsTab() {
  const t = useTranslations('settings.alerts');
  const tc = useTranslations('common');
  const { canEdit } = useWorkspace();
  const rules = useAlertRules();
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent>
        <QueryView query={rules}>
          {(list) => (
            <ul className="divide-y">
              {list.map((rule) => (
                <RuleRow key={rule.kind} rule={rule} />
              ))}
            </ul>
          )}
        </QueryView>
        <p className="mt-3 border-t pt-3 text-[13px] leading-5 text-muted-foreground">
          {t('again')}
        </p>
        {canEdit ? null : <Locked className="mt-2">{tc('viewerOnly')}</Locked>}
      </CardContent>
    </Card>
  );
}

interface Changes {
  enabled?: boolean;
  factor?: number;
  drop?: number;
}

function RuleRow({ rule }: { rule: AlertRule }) {
  const t = useTranslations('settings.alerts');
  const tc = useTranslations('common');
  const { workspaceId, canEdit } = useWorkspace();
  const { kind, enabled, params } = rule;
  const Icon = ALERT_ICONS[kind];
  const title = t(`${kind}.title`);
  const save = useWsMutation(
    (body: Changes) =>
      api<AlertRule>(`/workspaces/${workspaceId}/alert-rules/${kind}`, { method: 'PATCH', body }),
    ['alert-rules', 'alerts'],
  );
  const change = (changes: Changes) =>
    save.mutate(changes, { onSuccess: () => toast.success(tc('saved')) });
  // While the answer is on its way the switch already stands where it was put.
  const on = save.isPending ? (save.variables.enabled ?? enabled) : enabled;
  return (
    <li className="flex gap-3.5 py-4 first:pt-0 last:pb-0" data-alert={kind}>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-secondary/50">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 font-medium">{title}</p>
        <p className="mt-0.5 max-w-2xl text-[13px] leading-5 text-pretty text-muted-foreground">
          {t(`${kind}.body`)}
        </p>
        {kind === 'spend_spike' ? (
          <Amount
            label={t('spend_spike.param')}
            value={Number(params.factor ?? 3)}
            presets={FACTORS}
            show={(value, format) => t('spend_spike.option', { factor: format.number(value) })}
            disabled={!canEdit || !on || save.isPending}
            onChange={(factor) => change({ factor })}
          />
        ) : null}
        {kind === 'roas_drop' ? (
          <Amount
            label={t('roas_drop.param')}
            value={Number(params.drop ?? 0.35)}
            presets={DROPS}
            show={(value, format) => t('roas_drop.option', { share: format.percent(value, 0) })}
            disabled={!canEdit || !on || save.isPending}
            onChange={(drop) => change({ drop })}
          />
        ) : null}
        <Problem error={save.error} className="mt-2" />
      </div>
      <div className="flex shrink-0 items-start gap-2.5 pt-0.5">
        <span className="hidden text-xs leading-5 text-muted-foreground sm:block" aria-hidden>
          {on ? t('on') : t('off')}
        </span>
        <Switch
          checked={on}
          disabled={!canEdit || save.isPending}
          aria-label={t('watch', { rule: title })}
          onCheckedChange={(next) => change({ enabled: next })}
        />
      </div>
    </li>
  );
}

/** A few sensible steps, and the value in use if it is another one. */
function Amount({
  label,
  value,
  presets,
  show,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  presets: readonly number[];
  show: (value: number, format: ReturnType<typeof useFormat>) => string;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const format = useFormat();
  const options = [...new Set([...presets, value])].sort((a, b) => a - b);
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      <NativeSelect
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-8 w-44 text-[13px]"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {show(option, format)}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
