'use client';

import { useMutation } from '@tanstack/react-query';
import { DownloadIcon, MegaphoneIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useChannelName } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { Kpi } from '@/components/kpi';
import { NewShop } from '@/components/new-shop';
import { EmptyState, PageHeader, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Segmented } from '@/components/ui/tabs';
import { download } from '@/lib/api/client';
import type { Performance, PerformanceRow } from '@/lib/api/types';
import { byCatalog, channelKind } from '@/lib/channels';
import { useProblem } from '@/lib/errors';
import { groupsOf, roasTicks, SORT_KEYS, totalOf, widestGap } from '@/lib/performance';
import { usePerformance, useReportQuery } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { PerformanceTable, sortKeysOf } from './performance-table';
import { type TableState, useTableState } from './use-table-state';

const hasNumbers = (row: PerformanceRow) => row.spend > 0 || row.revenue !== 0 || row.visits > 0;
/** Search, direct and other free channels have no campaigns, so they are no row of that list. */
const isCampaign = (row: PerformanceRow) =>
  ['paid', 'owned'].includes(channelKind(row.channel)) && hasNumbers(row);

export function CampaignsView() {
  const t = useTranslations('campaigns');
  const tc = useTranslations('common');
  const format = useFormat();
  const table = useTableState();
  const channels = usePerformance('channel', table.basis);
  const campaigns = usePerformance('campaign', table.basis);
  const report = channels.data;
  const empty = report && !report.rows.some(hasNumbers);
  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={
          report && !empty
            ? t('subtitle', {
                period: tc('period', format.period(report.period)),
                previous: tc('period', format.period(report.previous)),
              })
            : t('intro')
        }
        actions={report && !empty ? <CsvButton report={report} /> : null}
      />
      <QueryView query={channels} loading={<CampaignsSkeleton />}>
        {(data) =>
          empty ? (
            <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              <Totals rows={data.rows} />
              <TableCard
                report={data}
                campaigns={campaigns.data?.rows.filter(isCampaign)}
                table={table}
              />
            </div>
          )
        }
      </QueryView>
    </>
  );
}

function CampaignsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-[44rem] rounded-xl" />
    </div>
  );
}

function CsvButton({ report }: { report: Performance }) {
  const t = useTranslations('campaigns');
  const problem = useProblem();
  const { locale } = useFormat();
  const { workspaceId } = useWorkspace();
  const query = useReportQuery();
  const { first, last } = report.period;
  const save = useMutation({
    mutationFn: () =>
      download(
        `/workspaces/${workspaceId}/performance.csv`,
        `nisba-${report.model}-${first}-${last}.csv`,
        { ...query, locale },
      ),
    onError: (error) => toast.error(problem(error)),
  });
  return (
    <Button
      variant="outline"
      title={t('csvHint')}
      data-action="csv"
      disabled={save.isPending}
      onClick={() => save.mutate()}
    >
      <DownloadIcon aria-hidden />
      {t('csv')}
    </Button>
  );
}

/** The sums of all paid ads, calculated like the ones of the overview. */
function Totals({ rows }: { rows: readonly PerformanceRow[] }) {
  const t = useTranslations('campaigns');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const total = totalOf(groupsOf(rows).paid);
  const { previous } = total;
  const before = (value: string) => t('before', { value });
  return (
    <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4 [&>*]:bg-card [&>*]:px-4 [&>*]:py-3.5 sm:[&>*]:px-5 sm:[&>*]:py-4 max-sm:[&>*>p:nth-child(2)]:text-[22px]">
      <Kpi
        label={t('kpi.roas')}
        value={format.ratio(total.roas)}
        now={total.roas}
        previous={previous.roas}
        hint={t('kpi.target', { value: format.ratio(workspace.targetRoas) })}
      />
      <Kpi
        label={t('kpi.claimed')}
        value={format.ratio(total.platformRoas)}
        hint={t('kpi.claimedHint', { amount: format.moneyShort(total.platformRevenue) })}
      />
      <Kpi
        label={t('kpi.spend')}
        value={format.money(total.spend)}
        now={total.spend}
        previous={previous.spend}
        good="neither"
        hint={before(format.money(previous.spend))}
      />
      <Kpi
        label={t('kpi.credited')}
        value={format.money(total.revenue)}
        now={total.revenue}
        previous={previous.revenue}
        hint={before(format.money(previous.revenue))}
      />
    </Card>
  );
}

function TableCard({
  report,
  campaigns,
  table,
}: {
  report: Performance;
  campaigns: readonly PerformanceRow[] | undefined;
  table: TableState;
}) {
  const t = useTranslations('campaigns');
  const format = useFormat();
  const name = useChannelName();
  const { workspace } = useWorkspace();
  const target = workspace.targetRoas;
  const byCampaign = table.level === 'campaign';
  const shown = byCampaign
    ? campaigns?.filter((row) => !table.channel || row.channel === table.channel)
    : report.rows.filter(hasNumbers);
  const rows = shown ?? [];
  const groups = groupsOf(rows);
  const judged = groups.paid.filter((row) => row.roas !== null);
  const reached = judged.filter((row) => (row.roas ?? 0) >= target).length;
  const gap = widestGap(judged);
  const calibrated = report.model === 'calibrated';
  return (
    <Card data-level={table.level}>
      <CardHeader
        title={
          judged.length
            ? t(`reach.${table.level}`, {
                count: reached,
                total: judged.length,
                target: format.ratio(target),
              })
            : t('tableTitle')
        }
        note={
          gap
            ? t('gap', {
                name: gap.campaign ?? name(gap.channel),
                claim: format.ratio(gap.platformRoas),
                roas: format.ratio(gap.roas),
              })
            : undefined
        }
        actions={
          <Segmented
            label={t('level.label')}
            value={table.level}
            onChange={table.setLevel}
            options={[
              { value: 'channel', label: t('level.channel') },
              { value: 'campaign', label: t('level.campaign') },
            ]}
          />
        }
      />
      <Toolbar table={table} rows={campaigns} />
      {!shown ? (
        <div className="px-4 pb-5 sm:px-5" aria-busy="true">
          <Skeleton className="h-[36rem]" />
        </div>
      ) : rows.length ? (
        <>
          <Legend target={target} tested={calibrated} table={table} />
          <PerformanceTable
            groups={groups}
            campaigns={campaigns}
            calibrations={calibrated ? report.calibrations : []}
            table={table}
            ticks={roasTicks([...groups.paid, ...(campaigns ?? []).filter(inFocus(table))], target)}
            target={target}
          />
        </>
      ) : (
        <EmptyState
          icon={MegaphoneIcon}
          className="m-4 mt-0 sm:m-5 sm:mt-0"
          title={t('none')}
          body={t('noneBody')}
        />
      )}
    </Card>
  );
}

/** Campaigns of the channel that is open share the axis with the channels above them. */
const inFocus = (table: TableState) => (row: PerformanceRow) =>
  row.channel === table.channel && channelKind(row.channel) === 'paid';

function Toolbar({
  table,
  rows,
}: {
  table: TableState;
  rows: readonly PerformanceRow[] | undefined;
}) {
  const t = useTranslations('campaigns');
  const name = useChannelName();
  const channels = [...new Set(rows?.map((row) => row.channel))].sort(byCatalog);
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
      <Segmented
        label={t('view.label')}
        value={table.view}
        onChange={table.setView}
        options={[
          { value: 'money', label: t('view.money') },
          { value: 'traffic', label: t('view.traffic') },
        ]}
      />
      <Segmented
        label={t('basis.label')}
        value={table.basis}
        onChange={table.setBasis}
        options={[
          { value: 'order', label: t('basis.order') },
          { value: 'touch', label: t('basis.touch') },
        ]}
      />
      {table.level === 'campaign' ? (
        <NativeSelect
          aria-label={t('filter')}
          data-filter="channel"
          className="h-8.5 w-auto max-w-full text-[13px]"
          value={table.channel ?? ''}
          onChange={(event) => table.setChannel(event.target.value || null)}
        >
          <option value="">{t('anyChannel')}</option>
          {channels.map((channel) => (
            <option key={channel} value={channel}>
              {name(channel)}
            </option>
          ))}
        </NativeSelect>
      ) : null}
      <NativeSelect
        aria-label={t('sort')}
        data-filter="sort"
        className="h-8.5 w-auto max-w-full text-[13px] sm:hidden"
        value={table.sort.key}
        onChange={(event) => {
          const key = SORT_KEYS.find((option) => option === event.target.value);
          if (key) table.setSort({ key, down: key !== 'name' });
        }}
      >
        {[...new Set([...sortKeysOf(table.view), table.sort.key])].map((key) => (
          <option key={key} value={key}>
            {t('sortBy', { column: t(`col.${key}`) })}
          </option>
        ))}
      </NativeSelect>
      <p className="basis-full text-[13px] leading-5 text-pretty text-muted-foreground">
        {t(`basisNote.${table.basis}`)}
      </p>
    </div>
  );
}

function Legend({ target, tested, table }: { target: number; tested: boolean; table: TableState }) {
  const t = useTranslations('campaigns.legend');
  const format = useFormat();
  if (table.view !== 'money') return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 border-t px-4 pt-3 pb-2 text-xs text-muted-foreground sm:px-5">
      <li className="flex items-center gap-1.5">
        <Mark kind="money" />
        {t('credited')}
      </li>
      <li className="flex items-center gap-1.5">
        <Mark kind="claim" />
        {t('claimed')}
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden
          className="h-3.5 border-s-[1.5px] border-dashed border-muted-foreground"
        />
        {t('target', { value: format.ratio(target) })}
      </li>
      {tested && table.level === 'channel' ? (
        <li className="flex items-center gap-1.5">
          <Mark kind="measured" />
          {t('tested')}
        </li>
      ) : null}
    </ul>
  );
}
