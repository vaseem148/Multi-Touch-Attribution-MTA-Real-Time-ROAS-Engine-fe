import { LandingView } from '@/components/landing/landing-view';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]'>) {
  await resolveLocale(params);
  return <LandingView />;
}
