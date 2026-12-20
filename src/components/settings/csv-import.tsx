'use client';

import { useMutation } from '@tanstack/react-query';
import { CheckCircle2Icon, FileSpreadsheetIcon, UploadIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type DragEvent, useId, useState } from 'react';
import { ChannelSign, useChannelName } from '@/components/channel';
import { Locked, Problem } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Segmented } from '@/components/ui/tabs';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { ImportRequest, ImportResult } from '@/lib/api/types';
import { useClock } from '@/lib/clock';
import { useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { convertible, CURRENCIES, decodeCsv, exampleCsv, lineCount, lineProblem } from './csv';

const PLATFORMS = ['google', 'meta', 'tiktok', 'snapchat', 'influencers', 'other'] as const;
const STEPS = ['file', 'check', 'done'] as const;
/** A file can have thousands of wrong lines. The first ones show what is wrong with it. */
const SHOWN_ERRORS = 8;

interface PickedFile {
  name: string;
  content: string;
}

/** Choose a file, look at what would be imported, import it. */
export function CsvImport() {
  const t = useTranslations('settings.spend.csv');
  const tc = useTranslations('common');
  const { workspace, workspaceId, canEdit } = useWorkspace();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [platform, setPlatform] = useState<ImportRequest['platform']>('google');
  const [currency, setCurrency] = useState(workspace.currency);
  const [monthFirst, setMonthFirst] = useState(false);
  const [channels, setChannels] = useState<Record<string, string>>({});

  const path = `/workspaces/${workspaceId}/spend/import`;
  const request = (picked: PickedFile, dryRun: boolean): ImportRequest => ({
    filename: picked.name,
    content: picked.content,
    platform,
    currency,
    monthFirst,
    channels,
    dryRun,
  });
  const check = useMutation({
    mutationFn: (picked: PickedFile) =>
      api<ImportResult>(path, { method: 'POST', body: request(picked, true) }),
  });
  const save = useWsMutation((picked: PickedFile) =>
    api<ImportResult>(path, { method: 'POST', body: request(picked, false) }),
  );

  const pick = (next: PickedFile | null) => {
    setFile(next);
    setChannels({});
    check.reset();
    save.reset();
  };
  /** Another platform, currency or date order gives another result, so the old one goes. */
  const change = (apply: () => void) => {
    apply();
    setChannels({});
    check.reset();
    save.reset();
  };

  const step = save.data ? 'done' : check.data ? 'check' : 'file';
  return (
    <Card data-csv={step}>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="grid grid-cols-1 gap-4">
        {workspace.isSimulated && canEdit ? <Locked>{t('demo')}</Locked> : null}
        {canEdit ? (
          <>
            <Steps current={step} />
            {save.data ? (
              <Done result={save.data} onNext={() => pick(null)} />
            ) : (
              <>
                <FileField file={file} onPick={pick} />
                {file ? (
                  <form
                    className="grid grid-cols-1 gap-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      check.mutate(file);
                    }}
                  >
                    <Options
                      platform={platform}
                      currency={currency}
                      monthFirst={monthFirst}
                      onPlatform={(value) => change(() => setPlatform(value))}
                      onCurrency={(value) => change(() => setCurrency(value))}
                      onMonthFirst={(value) => change(() => setMonthFirst(value))}
                    />
                    {check.data ? null : (
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          type="submit"
                          disabled={check.isPending || !convertible(currency, workspace.currency)}
                          data-action="check-csv"
                        >
                          {check.isPending ? t('checking') : t('check')}
                        </Button>
                        <p className="text-[13px] text-muted-foreground">{t('checkHint')}</p>
                      </div>
                    )}
                    <Problem error={check.error} />
                  </form>
                ) : null}
                {file && check.data ? (
                  <Preview
                    result={check.data}
                    channels={channels}
                    onChannel={(name, channel) => setChannels({ ...channels, [name]: channel })}
                    onImport={() => save.mutate(file)}
                    busy={save.isPending}
                    error={save.error}
                  />
                ) : null}
              </>
            )}
          </>
        ) : (
          <Locked>{tc('viewerOnly')}</Locked>
        )}
      </CardContent>
    </Card>
  );
}

function Steps({ current }: { current: (typeof STEPS)[number] }) {
  const t = useTranslations('settings.spend.csv');
  const at = STEPS.indexOf(current);
  return (
    <ol
      aria-label={t('steps')}
      className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 sm:gap-x-2"
    >
      {STEPS.map((step, index) => (
        <li
          key={step}
          aria-current={index === at ? 'step' : undefined}
          className="flex items-center gap-1.5 text-[13px] text-muted-foreground aria-[current=step]:font-medium aria-[current=step]:text-foreground sm:gap-2"
        >
          {index ? <span className="h-px w-2 bg-axis sm:w-5" aria-hidden /> : null}
          <span
            aria-hidden
            className={cn(
              'grid size-5 place-items-center rounded-full border text-[11px] leading-none tabular',
              index <= at && 'border-money bg-money-strong font-semibold text-money-ink',
            )}
          >
            {index + 1}
          </span>
          {t(`step.${step}`)}
        </li>
      ))}
    </ol>
  );
}

function FileField({
  file,
  onPick,
}: {
  file: PickedFile | null;
  onPick: (file: PickedFile | null) => void;
}) {
  const t = useTranslations('settings.spend.csv');
  const id = useId();
  const now = useClock();
  const [over, setOver] = useState(false);

  const read = async (picked: File | undefined) => {
    if (!picked) return;
    const bytes = new Uint8Array(await picked.arrayBuffer());
    onPick({ name: picked.name, content: decodeCsv(bytes) });
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void read(event.dataTransfer.files[0]);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-dashed border-input p-4 transition-colors',
        over && 'border-money bg-money-soft',
        file && 'border-solid',
      )}
    >
      <FileSpreadsheetIcon className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1 basis-44">
        <p className="truncate text-sm font-medium" data-file={file?.name}>
          {file ? <bdi>{file.name}</bdi> : t('drop')}
        </p>
        <p className="text-xs leading-5 text-muted-foreground">
          {file ? t('lines', { count: lineCount(file.content) }) : t('dropHint')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {file ? null : (
          <Button
            variant="ghost"
            size="sm"
            data-action="example-csv"
            onClick={() => onPick({ name: t('exampleName'), content: exampleCsv(now) })}
          >
            {t('example')}
          </Button>
        )}
        <label
          htmlFor={id}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-2.5 text-xs font-medium transition-colors focus-within:ring-2 focus-within:ring-ring/70 hover:bg-secondary"
        >
          <UploadIcon className="size-3.5" aria-hidden />
          {file ? t('another') : t('choose')}
          <input
            id={id}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="sr-only"
            onChange={(event) => {
              void read(event.target.files?.[0]);
              event.target.value = ''; // the same file again, after it was corrected
            }}
          />
        </label>
      </div>
    </div>
  );
}

function Options({
  platform,
  currency,
  monthFirst,
  onPlatform,
  onCurrency,
  onMonthFirst,
}: {
  platform: ImportRequest['platform'];
  currency: string;
  monthFirst: boolean;
  onPlatform: (platform: ImportRequest['platform']) => void;
  onCurrency: (currency: string) => void;
  onMonthFirst: (monthFirst: boolean) => void;
}) {
  const t = useTranslations('settings.spend.csv');
  const id = useId();
  const { workspace } = useWorkspace();
  const to = workspace.currency;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Field label={t('platform')} htmlFor={`${id}platform`}>
        <NativeSelect
          id={`${id}platform`}
          value={platform}
          onChange={(event) => onPlatform(event.target.value as ImportRequest['platform'])}
        >
          {PLATFORMS.map((option) => (
            <option key={option} value={option}>
              {t(`platforms.${option}`)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field
        label={t('currency')}
        htmlFor={`${id}currency`}
        hint={currency === to ? t('currencySame') : t('currencyRate', { to })}
        error={convertible(currency, to) ? undefined : t('currencyNo', { from: currency, to })}
      >
        <NativeSelect
          id={`${id}currency`}
          value={currency}
          onChange={(event) => onCurrency(event.target.value)}
        >
          {CURRENCIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid grid-cols-1 content-start gap-1.5">
        <p className="text-xs leading-none font-medium">{t('dates')}</p>
        <Segmented
          label={t('dates')}
          value={monthFirst ? 'month' : 'day'}
          options={[
            { value: 'day', label: t('dayFirst') },
            { value: 'month', label: t('monthFirst') },
          ]}
          onChange={(value) => onMonthFirst(value === 'month')}
          className="justify-self-start"
        />
      </div>
    </div>
  );
}

function Preview({
  result,
  channels,
  onChannel,
  onImport,
  busy,
  error,
}: {
  result: ImportResult;
  channels: Record<string, string>;
  onChannel: (name: string, channel: string) => void;
  onImport: () => void;
  busy: boolean;
  error: unknown;
}) {
  const t = useTranslations('settings.spend.csv');
  const name = useChannelName();
  const format = useFormat();
  const { workspace, catalog } = useWorkspace();
  const usable = result.campaigns.length > 0;
  const choices = catalog.channels.filter(({ kind }) => kind === 'paid' || kind === 'owned');
  const facts = [
    [t('days'), format.number(result.days)],
    [t('campaigns'), format.number(result.campaigns.length)],
    [t('spend'), format.money(result.spend)],
    [t('left'), format.number(result.errors.length)],
  ] as const;
  return (
    <div className="grid animate-rise grid-cols-1 gap-4" data-preview>
      {usable ? (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 text-lg leading-6 font-semibold tabular">{value}</dd>
              </div>
            ))}
          </dl>
          <div>
            <p className="mb-2 text-[13px] leading-5 text-muted-foreground">{t('channelNote')}</p>
            <ul className="max-h-96 scrollbar-thin divide-y overflow-y-auto rounded-lg border">
              {result.campaigns.map((campaign) => {
                const channel = channels[campaign.name] ?? campaign.channel;
                return (
                  <li
                    key={campaign.name}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5"
                  >
                    <span className="min-w-0 flex-1 basis-40 text-sm font-medium raw-text">
                      <bdi>{campaign.name}</bdi>
                    </span>
                    <span className="text-sm tabular">{format.money(campaign.spend)}</span>
                    <span className="flex w-full items-center gap-2 sm:w-60">
                      <ChannelSign channel={channel} />
                      <NativeSelect
                        aria-label={t('channelOf', { name: campaign.name })}
                        value={channel}
                        onChange={(event) => onChannel(campaign.name, event.target.value)}
                        className="h-8 text-[13px]"
                      >
                        {choices.map(({ key }) => (
                          <option key={key} value={key}>
                            {name(key)}
                          </option>
                        ))}
                      </NativeSelect>
                      {channel === campaign.channel ? null : (
                        <Badge tone="money">{t('corrected')}</Badge>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      ) : null}
      {result.errors.length ? <WrongLines result={result} /> : null}
      {usable ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="money"
            disabled={busy || workspace.isSimulated}
            onClick={onImport}
            data-action="import-csv"
          >
            {busy ? t('importing') : t('import', { spend: format.money(result.spend) })}
          </Button>
          {workspace.isSimulated ? <Locked>{t('demo')}</Locked> : null}
          <Problem error={error} />
        </div>
      ) : (
        <Problem error={t('nothing')} />
      )}
    </div>
  );
}

function WrongLines({ result }: { result: ImportResult }) {
  const t = useTranslations('settings.spend.csv');
  const { number } = useFormat();
  const hidden = result.errors.length - SHOWN_ERRORS;
  return (
    <div
      className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3"
      data-wrong={result.errors.length}
    >
      <p className="text-sm font-medium">{t('errorsTitle', { count: result.errors.length })}</p>
      <ul className="mt-1.5 grid gap-1 text-[13px] leading-5">
        {result.errors.slice(0, SHOWN_ERRORS).map(({ line, message }) => {
          const problem = lineProblem(message);
          return (
            <li key={`${line}-${message}`} className="flex flex-wrap gap-x-2">
              <span className="font-medium tabular">{t('line', { number: line })}</span>
              <span className="min-w-0 raw-text text-muted-foreground">
                {'value' in problem
                  ? t(`error.${problem.key}`, { value: problem.value })
                  : t(`error.${problem.key}`)}
              </span>
            </li>
          );
        })}
        {hidden > 0 ? <li className="text-muted-foreground tabular">+{number(hidden)}</li> : null}
      </ul>
      <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{t('errorsNote')}</p>
    </div>
  );
}

function Done({ result, onNext }: { result: ImportResult; onNext: () => void }) {
  const t = useTranslations('settings.spend.csv');
  const format = useFormat();
  return (
    <div
      role="status"
      className="flex animate-rise flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-good/25 bg-good/10 p-4"
    >
      <CheckCircle2Icon className="size-6 shrink-0 text-good" aria-hidden />
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-sm font-semibold">
          {t('doneTitle', { count: result.campaigns.length })}
        </p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
          {t('doneBody', { spend: format.money(result.spend), days: result.days })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onNext}>
          {t('next')}
        </Button>
        <Button asChild size="sm">
          <Link href="/campaigns">{t('campaignsLink')}</Link>
        </Button>
      </div>
    </div>
  );
}
