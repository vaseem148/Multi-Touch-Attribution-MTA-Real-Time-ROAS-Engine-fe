import { AppShell } from '@/components/layout/app-shell';
import { resolveLocale } from '@/i18n/params';

export default async function AppLayout({ children, params }: LayoutProps<'/[locale]'>) {
  await resolveLocale(params);
  return <AppShell>{children}</AppShell>;
}
