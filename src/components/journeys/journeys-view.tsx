'use client';

import { useTranslations } from 'next-intl';
import { NewShop } from '@/components/new-shop';
import { PageHeader, QueryView } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import { useJourneys } from '@/lib/queries';
import { DecideCard } from './decide-card';
import { OrdersCard } from './orders-card';
import { PathsCard } from './paths-card';
import { RolesCard } from './roles-card';

export function JourneysView() {
  const t = useTranslations('journeys');
  const query = useJourneys();
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <QueryView query={query} loading={<JourneysSkeleton />}>
        {(journeys) =>
          journeys.orders ? (
            <div className="grid grid-cols-1 gap-4">
              <DecideCard journeys={journeys} />
              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                <RolesCard journeys={journeys} />
                <PathsCard journeys={journeys} />
              </div>
              <OrdersCard channels={journeys.roles.map((role) => role.channel)} />
            </div>
          ) : (
            <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
          )
        }
      </QueryView>
    </>
  );
}

function JourneysSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <Skeleton className="h-72 rounded-xl" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Skeleton className="h-[34rem] rounded-xl" />
        <Skeleton className="h-[34rem] rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
