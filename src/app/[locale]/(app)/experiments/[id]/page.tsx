import type { Metadata } from 'next';
import { ExperimentView } from '@/components/experiments/detail-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/experiments/[id]'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'experiments');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  const { id } = await params;
  return <ExperimentView id={id} />;
}
