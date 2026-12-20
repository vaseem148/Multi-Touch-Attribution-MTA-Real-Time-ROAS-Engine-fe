import type { Metadata } from 'next';
import { BudgetView } from '@/components/budget/budget-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/budget'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'budget');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <BudgetView />;
}
