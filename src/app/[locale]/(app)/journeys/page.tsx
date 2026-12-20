import type { Metadata } from 'next';
import { JourneysView } from '@/components/journeys/journeys-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/journeys'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'journeys');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <JourneysView />;
}
