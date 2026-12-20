'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PathSigns, useChannelName } from '@/components/channel';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Journeys } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';

const FIRST_LOOK = 12;

/** The most common orders of channels before a purchase, with what they brought. */
export function PathsCard({ journeys }: { journeys: Journeys }) {
  const t = useTranslations('journeys');
  const format = useFormat();
  const name = useChannelName();
  const [all, setAll] = useState(false);
  const paths = all ? journeys.paths : journeys.paths.slice(0, FIRST_LOOK);
  const hidden = journeys.paths.length - FIRST_LOOK;
  const most = Math.max(1, ...journeys.paths.map((path) => path.orders));
  return (
    <Card className="flex flex-col">
      <CardHeader title={t('pathsTitle')} note={t('pathsNote')} />
      <div className="flex-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y text-xs text-muted-foreground">
              <th scope="col" className="py-2 ps-4 text-start font-medium sm:ps-5">
                {t('path')}
              </th>
              <th scope="col" className="py-2 ps-3 text-end font-medium">
                {t('ordersHead')}
              </th>
              <th scope="col" className="py-2 ps-3 pe-4 text-end font-medium sm:pe-5">
                {t('revenueHead')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {paths.map((path) => (
              <tr key={path.steps.join('>')} data-path>
                <th scope="row" className="py-2 ps-4 text-start font-normal sm:ps-5">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <PathSigns path={path.steps} />
                    <span className="text-[13px] text-muted-foreground max-sm:w-full">
                      {path.steps.map(name).join(t('then'))}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="mt-1.5 block h-[3px] rounded-e-full bg-money/70"
                    style={{ width: `${(path.orders / most) * 100}%` }}
                  />
                </th>
                <td className="py-2 ps-3 text-end align-top tabular">
                  {format.number(path.orders)}
                </td>
                <td
                  className="py-2 ps-3 pe-4 text-end align-top whitespace-nowrap tabular sm:pe-5"
                  title={t('average', {
                    visits: format.number(path.visits, 1),
                    days: format.number(path.days, 1),
                  })}
                >
                  {format.moneyShort(path.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 ? (
        <div className="border-t px-4 py-2.5 sm:px-5">
          <Button
            variant="ghost"
            size="sm"
            className="-ms-2.5"
            aria-expanded={all}
            data-action="more-paths"
            onClick={() => setAll(!all)}
          >
            {all ? t('showLess') : t('showAll', { count: hidden })}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
