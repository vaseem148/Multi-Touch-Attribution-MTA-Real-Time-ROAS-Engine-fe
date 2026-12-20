import type { Metadata } from 'next';
import { LoginView } from '@/components/auth/login-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

export function generateMetadata({ params }: PageProps<'/[locale]/login'>): Promise<Metadata> {
  return navTitle(params, 'login');
}

export default async function LoginPage({ params }: PageProps<'/[locale]/login'>) {
  await resolveLocale(params);
  return <LoginView />;
}
