import type { Metadata } from 'next';
import { AskView } from '@/components/ask/ask-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/ask'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'ask');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <AskView />;
}
