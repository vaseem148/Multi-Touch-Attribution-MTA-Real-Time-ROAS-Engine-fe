import type { Metadata } from 'next';
import { ThanksView } from '@/components/shop/thanks-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/shop/thanks/[token]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // The address is the only key to the order, so it should not end up in a search engine.
  return { ...(await navTitle(params, 'thanks')), robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  const { token } = await params;
  return <ThanksView token={token} />;
}
