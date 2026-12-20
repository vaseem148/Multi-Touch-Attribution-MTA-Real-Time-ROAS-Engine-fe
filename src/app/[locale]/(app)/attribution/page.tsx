import type { Metadata } from 'next';
import { AttributionView } from '@/components/attribution/attribution-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/attribution'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'attribution');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <AttributionView />;
}
