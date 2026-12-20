import type { Metadata } from 'next';
import { OverviewView } from '@/components/overview/overview-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/overview'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'overview');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <OverviewView />;
}
