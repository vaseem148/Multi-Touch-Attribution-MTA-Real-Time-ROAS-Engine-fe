import type { Metadata } from 'next';
import { HealthView } from '@/components/health/health-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/health'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'health');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <HealthView />;
}
