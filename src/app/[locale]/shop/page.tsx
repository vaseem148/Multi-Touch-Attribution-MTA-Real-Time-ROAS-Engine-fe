import type { Metadata } from 'next';
import { ShopView } from '@/components/shop/shop-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/shop'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'shop');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <ShopView />;
}
