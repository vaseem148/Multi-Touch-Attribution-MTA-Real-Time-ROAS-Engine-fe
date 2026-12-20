import type { Metadata } from 'next';
import { NewExperimentView } from '@/components/experiments/new-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/experiments/new'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'newExperiment');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <NewExperimentView />;
}
