'use client';

import {
  ArrowRightIcon,
  ChartNoAxesCombinedIcon,
  CrownIcon,
  EyeIcon,
  Loader2Icon,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { useAuth } from '@/lib/auth/auth-provider';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/config';
import { useProblem } from '@/lib/errors';
import { cn } from '@/lib/utils';

const ICONS: Record<(typeof DEMO_ACCOUNTS)[number]['key'], LucideIcon> = {
  owner: CrownIcon,
  analyst: ChartNoAxesCombinedIcon,
  viewer: EyeIcon,
};

/** One-click sign-in for each demo role. The first role is the one to start with. */
export function DemoLogin({ next = '/live', className }: { next?: string; className?: string }) {
  const t = useTranslations('demo');
  const { login } = useAuth();
  const router = useRouter();
  const problem = useProblem();
  const [pending, setPending] = useState<string | null>(null);

  async function signIn(key: string, email: string) {
    setPending(key);
    try {
      await login(email, DEMO_PASSWORD);
      router.push(next);
    } catch (error) {
      toast.error(problem(error));
      setPending(null);
    }
  }

  return (
    <div className={cn('grid grid-cols-1 gap-2.5', className)}>
      {DEMO_ACCOUNTS.map(({ key, email }, index) => {
        const Icon = pending === key ? Loader2Icon : ICONS[key];
        const first = index === 0;
        return (
          <button
            key={key}
            data-demo={key}
            type="button"
            disabled={pending !== null}
            onClick={() => void signIn(key, email)}
            className={cn(
              'group flex cursor-pointer items-center gap-3.5 rounded-xl border bg-card px-4 py-3.5 text-start transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-wait disabled:opacity-70',
              first &&
                'border-transparent bg-money-strong text-money-ink shadow-[inset_0_1px_0_rgb(255_255_255/35%)] hover:bg-money-strong/90',
            )}
          >
            <Icon
              className={cn('size-4.5 shrink-0', pending === key && 'animate-spin')}
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-5 font-semibold">{t(`${key}.title`)}</span>
              <span
                className={cn(
                  'mt-0.5 block text-[13px] leading-4.5',
                  first ? 'text-money-ink/80' : 'text-muted-foreground',
                )}
              >
                {t(`${key}.body`)}
              </span>
            </span>
            <ArrowRightIcon
              className="size-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
