'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ChannelLabel, ChannelSign } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { MODEL_GROUPS } from '@/components/figures/model-picker';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Segmented } from '@/components/ui/tabs';
import type { ModelsReport } from '@/lib/api/types';
import { matrixOf, type MatrixCell, REST } from '@/lib/attribution';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

type View = 'error' | 'share' | 'money';

/** Half a point of revenue is noise; the strongest colour still leaves the number readable. */
const QUIET = 0.005;
const STRONGEST = 62;

/**
 * Channels by models. Coloured by error, the eight click columns show the same pattern, and the
 * calibrated one is nearly plain: that is the argument of the product in one table.
 */
export function MatrixCard({ report }: { report: ModelsReport }) {
  const t = useTranslations('attribution.map');
  const tm = useTranslations('models');
  const tc = useTranslations('charts');
  const format = useFormat();
  const graded = report.truth !== null;
  const [chosen, setView] = useState<View>('error');
  const view = graded || chosen !== 'error' ? chosen : 'share';
  const rows = matrixOf(report);
  const groups = MODEL_GROUPS.map((group) => ({
    key: group.key,
    models: group.models.filter((model) => rows[0]?.cells[model]),
  })).filter((group) => group.models.length);
  const worst = Math.max(
    ...rows.flatMap((row) =>
      Object.values(row.cells).map((cell: MatrixCell) => Math.abs(cell.error ?? 0)),
    ),
    QUIET,
  );
  const points = (value: number) => (Math.abs(value) < QUIET ? '0' : format.signed(value * 100));
  const text = (cell: Pick<MatrixCell, 'money' | 'share' | 'error'>) =>
    view === 'error'
      ? points(cell.error ?? 0)
      : view === 'share'
        ? format.percent(cell.share)
        : format.compact(cell.money);
  const tint = (error: number | null) => {
    if (view !== 'error' || error === null || Math.abs(error) < QUIET) return undefined;
    const strength = Math.round((Math.abs(error) / worst) * STRONGEST);
    return `color-mix(in srgb, var(${error > 0 ? '--over' : '--under'}) ${strength}%, var(--card))`;
  };

  return (
    <Card data-matrix={view}>
      <CardHeader
        title={graded ? t('title') : t('titleReal')}
        note={t(`note.${view}`)}
        actions={
          <Segmented<View>
            label={t('view')}
            value={view}
            onChange={setView}
            options={[
              ...(graded ? [{ value: 'error' as const, label: t('error') }] : []),
              { value: 'share', label: t('share') },
              { value: 'money', label: t('money') },
            ]}
          />
        }
      />
      <CardContent>
        {view === 'error' ? (
          <p
            className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"
            aria-hidden
          >
            {t('under')}
            <span className="flex overflow-hidden rounded-[3px]">
              {[-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((step) => (
                <span
                  key={step}
                  className="h-3 w-6 border border-card"
                  style={{ background: tint(step * worst) ?? 'var(--secondary)' }}
                />
              ))}
            </span>
            {t('over')}
          </p>
        ) : null}
        <div
          className="scrollbar-thin overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label={t('title')}
        >
          <table className="w-full min-w-[56rem] table-fixed border-separate border-spacing-[2px] text-[13px]">
            <thead>
              <tr>
                <td className="sticky start-0 z-10 w-44 bg-card" />
                {groups.map((group) => (
                  <th
                    key={group.key}
                    scope="colgroup"
                    colSpan={group.models.length}
                    className="pb-1 text-center eyebrow font-medium"
                  >
                    <span className="block truncate border-b pb-1">
                      {group.key === 'tested' ? t('tested') : tm(`group.${group.key}`)}
                    </span>
                  </th>
                ))}
                {graded ? <td /> : null}
              </tr>
              <tr className="align-bottom">
                <th
                  scope="col"
                  className="sticky start-0 z-10 bg-card pb-2 text-start text-xs font-medium text-muted-foreground"
                >
                  {tc('channel')}
                </th>
                {groups.flatMap((group) =>
                  group.models.map((model) => (
                    <th
                      key={model}
                      scope="col"
                      className="px-1 pb-2 text-center text-xs leading-4 font-medium"
                    >
                      {tm(`name.${model}`)}
                    </th>
                  )),
                )}
                {graded ? (
                  <th scope="col" className="px-1 pb-2 text-center text-xs font-medium">
                    <span className="inline-flex items-center gap-1 text-truth-text">
                      <Mark kind="truth" className="size-3.5" />
                      {t('truth')}
                    </span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.channel}>
                  <th
                    scope="row"
                    className="sticky start-0 z-10 bg-card pe-3 text-start font-medium"
                  >
                    {row.channel === REST ? (
                      <span className="flex items-center gap-2" title={t('restHint')}>
                        <ChannelSign channel="baseline" />
                        <span className="truncate">{t('rest')}</span>
                      </span>
                    ) : (
                      <ChannelLabel channel={row.channel} />
                    )}
                  </th>
                  {groups.flatMap((group) =>
                    group.models.map((model) => {
                      const cell = row.cells[model];
                      return (
                        <td
                          key={model}
                          className={cn(
                            'h-9 rounded-[4px] text-center tabular transition-colors',
                            view === 'error' ? 'bg-secondary/60 font-medium' : 'bg-secondary/35',
                          )}
                          style={{ background: tint(cell?.error ?? null) }}
                        >
                          {cell ? text(cell) : '–'}
                        </td>
                      );
                    }),
                  )}
                  {graded ? (
                    <td className="h-9 rounded-[4px] bg-truth-soft text-center font-medium tabular">
                      {row.truth
                        ? view === 'money'
                          ? format.compact(row.truth.money)
                          : format.percent(row.truth.share)
                        : '–'}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
