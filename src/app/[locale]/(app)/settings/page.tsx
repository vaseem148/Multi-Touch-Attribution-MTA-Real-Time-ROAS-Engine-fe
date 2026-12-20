import type { Metadata } from 'next';
import { SettingsView } from '@/components/settings/settings-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/settings'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'settings');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <SettingsView />;
}
