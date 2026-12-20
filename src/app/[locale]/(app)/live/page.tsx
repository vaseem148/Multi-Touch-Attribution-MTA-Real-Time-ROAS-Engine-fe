import type { Metadata } from 'next';
import { LiveView } from '@/components/live/live-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/live'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'live');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <LiveView />;
}
