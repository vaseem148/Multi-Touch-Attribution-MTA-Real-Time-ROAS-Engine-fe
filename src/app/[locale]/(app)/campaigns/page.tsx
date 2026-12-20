import type { Metadata } from 'next';
import { CampaignsView } from '@/components/campaigns/campaigns-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/campaigns'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'campaigns');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <CampaignsView />;
}
