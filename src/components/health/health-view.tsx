'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { PageHeader, QueryView } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import type { TrackingHealth } from '@/lib/api/types';
import { useTrackingHealth } from '@/lib/queries';
import { ChecksCard } from './checks-card';
import { EventsCard } from './events-card';
import { HoursCard } from './hours-card';
import { InstallCard, ServerCard } from './setup-cards';

export function HealthView() {
  const t = useTranslations('health');
  const query = useTrackingHealth();
  const waiting = query.data?.lastEventAt === null;
  return (
    <>
      <PageHeader title={t('title')} subtitle={t(waiting ? 'setup' : 'subtitle')} />
      <QueryView query={query} loading={<HealthSkeleton />}>
        {(health) => <HealthPage health={health} />}
      </QueryView>
    </>
  );
}

function HealthSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <Skeleton className="h-112 rounded-xl" />
      <Skeleton className="h-112 rounded-xl" />
    </div>
  );
}

/** Links to a step of the setup carry a hash, but their target exists only after loading. */
function useHash() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
}

function HealthPage({ health }: { health: TrackingHealth }) {
  // A new shop starts with the setup. The order stays when its first event arrives, so nothing
  // jumps away from somebody who is following the steps.
  const [isNew] = useState(health.lastEventAt === null);
  useHash();
  const setup = (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      <InstallCard working={health.visits > 0} />
      <ServerCard working={health.serverOrders > 0} />
    </div>
  );
  return (
    <div className="grid grid-cols-1 gap-4">
      {isNew ? setup : null}
      <ChecksCard health={health} />
      {isNew ? null : <HoursCard hours={health.hours} />}
      <EventsCard isNew={health.lastEventAt === null} />
      {isNew ? null : setup}
    </div>
  );
}
