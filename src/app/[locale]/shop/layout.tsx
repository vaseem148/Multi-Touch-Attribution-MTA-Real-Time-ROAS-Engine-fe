import { ShopShell } from '@/components/shop/shop-shell';
import { resolveLocale } from '@/i18n/params';

/** The public demo shop: no login, and a look of its own. */
export default async function ShopLayout({ children, params }: LayoutProps<'/[locale]/shop'>) {
  await resolveLocale(params);
  return <ShopShell>{children}</ShopShell>;
}
