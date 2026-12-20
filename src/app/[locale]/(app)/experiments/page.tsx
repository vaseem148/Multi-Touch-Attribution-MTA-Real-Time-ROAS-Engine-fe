import type { Metadata } from 'next';
import { ExperimentsView } from '@/components/experiments/experiments-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/experiments'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'experiments');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <ExperimentsView />;
}
