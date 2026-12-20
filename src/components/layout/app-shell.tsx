'use client';

import {
  ActivityIcon,
  ArrowUpRightIcon,
  CheckIcon,
  FlaskConicalIcon,
  GaugeIcon,
  HeartPulseIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  type LucideIcon,
  MenuIcon,
  MessageCircleQuestionIcon,
  RouteIcon,
  ScaleIcon,
  SettingsIcon,
  ShoppingBagIcon,
  Table2Icon,
  TestTubeDiagonalIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { OrderDrawer } from '@/components/orders/order-drawer';
import { ErrorState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTitle, DialogTrigger, SheetContent } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { getPathname, Link, usePathname, useRouter } from '@/i18n/navigation';
import { useAuth, useMe } from '@/lib/auth/auth-provider';
import { DemoClockProvider } from '@/lib/demo-clock';
import { initials } from '@/lib/format';
import { RealtimeProvider } from '@/lib/realtime';
import { useFiltersInUrl } from '@/lib/use-filters';
import { cn } from '@/lib/utils';
import { selectWorkspace, useWorkspace, WorkspaceProvider } from '@/lib/workspace';
import { AlertsMenu } from './alerts-menu';
import { LiveIndicator, LocaleSwitcher, ThemeToggle } from './controls';
import { HeaderClock } from './demo-clock';
import { Logo, LogoMark } from './logo';
import { ModelFilter, PeriodPicker } from './report-filters';

interface NavItem {
  href: string;
  key:
    | 'live'
    | 'overview'
    | 'attribution'
    | 'journeys'
    | 'campaigns'
    | 'experiments'
    | 'budget'
    | 'health'
    | 'ask'
    | 'settings';
  icon: LucideIcon;
  /** Which of the header's filters change this page. */
  period?: true;
  model?: true;
}

const NAV = [
  {
    group: 'groupNow',
    items: [
      { href: '/live', key: 'live', icon: ActivityIcon, model: true },
      { href: '/overview', key: 'overview', icon: LayoutDashboardIcon, period: true, model: true },
    ],
  },
  {
    group: 'groupCredit',
    items: [
      { href: '/attribution', key: 'attribution', icon: ScaleIcon, period: true },
      { href: '/journeys', key: 'journeys', icon: RouteIcon, period: true },
      { href: '/campaigns', key: 'campaigns', icon: Table2Icon, period: true, model: true },
    ],
  },
  {
    group: 'groupProof',
    items: [
      { href: '/experiments', key: 'experiments', icon: TestTubeDiagonalIcon },
      { href: '/budget', key: 'budget', icon: GaugeIcon, model: true },
    ],
  },
  {
    group: 'groupData',
    items: [
      { href: '/health', key: 'health', icon: HeartPulseIcon },
      { href: '/ask', key: 'ask', icon: MessageCircleQuestionIcon, model: true },
      { href: '/settings', key: 'settings', icon: SettingsIcon },
    ],
  },
] as const satisfies readonly { group: string; items: readonly NavItem[] }[];

const isOn = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Sends anonymous visitors to /login?next=..., renders children once signed in. */
function AuthGuard({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (auth.status === 'anonymous') {
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [auth.status, router, pathname]);
  if (auth.status === 'unreachable') {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <ErrorState onRetry={auth.retry} />
      </div>
    );
  }
  return auth.status === 'authenticated' ? <>{children}</> : <ShellSkeleton />;
}

/** Same geometry as the real shell, so nothing jumps when the data arrives. */
function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:ps-58" aria-busy="true">
      <div className="fixed inset-y-0 start-0 hidden w-58 border-e bg-card px-3 py-4 lg:block">
        <div className="px-2">
          <Logo />
        </div>
        <div className="mt-8 space-y-2">
          {Array.from({ length: 10 }, (_, index) => (
            <Skeleton key={index} className="h-7" />
          ))}
        </div>
      </div>
      <div className="h-14 border-b" />
      <div className="mx-auto max-w-[92rem] space-y-4 px-4 py-6 sm:px-7">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  return (
    <nav className="grid gap-5" aria-label={t('label')}>
      {NAV.map((section) => (
        <div key={section.group} className="grid gap-0.5">
          <p className="mb-1 px-2.5 eyebrow">{t(section.group)}</p>
          {section.items.map(({ href, key, icon: Icon }) => {
            const active = isOn(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-8.5 items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-secondary/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70',
                  active &&
                    'bg-secondary font-medium text-foreground before:absolute before:inset-y-2 before:-start-3 before:w-[3px] before:rounded-e-full before:bg-money',
                )}
              >
                <Icon className={cn('size-4', active && 'text-money-text')} aria-hidden />
                {t(key)}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** The way into the demo shop. It opens beside the dashboard, whose clock keeps the market alive. */
function ShopLink() {
  const t = useTranslations('shell');
  const { workspace } = useWorkspace();
  if (!workspace.isSimulated) return null;
  return (
    <Link
      href="/shop"
      target="_blank"
      prefetch={false}
      className="group flex items-start gap-2.5 rounded-lg border bg-background/60 p-3 text-start transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70"
    >
      <ShoppingBagIcon className="mt-0.5 size-4 shrink-0 text-money-text" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[13px] leading-5 font-medium">
          {t('openShop')}
          <ArrowUpRightIcon
            className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-px rtl:-scale-x-100"
            aria-hidden
          />
        </span>
        <span className="block text-xs leading-4 text-pretty text-muted-foreground">
          {t('openShopHint')}
        </span>
      </span>
    </Link>
  );
}

function UserMenu() {
  const t = useTranslations();
  const { user, logout } = useAuth();
  const { workspace, workspaceId, role } = useWorkspace();
  const me = useMe();
  const locale = useLocale();
  if (!user) return null;
  const shops = me.data?.workspaces ?? [];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-menu="user"
          className="ms-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border bg-secondary text-[11px] font-semibold outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70"
          aria-label={t('shell.user', { name: user.name })}
        >
          {initials(user.name)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span className="block font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground" dir="ltr">
            {user.email}
          </span>
          <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge>{t(`roles.${role}`)}</Badge>
            <span className="truncate" dir="auto">
              {workspace.name}
            </span>
          </span>
        </DropdownMenuLabel>
        {shops.length > 1 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="pb-0.5 text-xs text-muted-foreground">
              {t('shell.switchShop')}
            </DropdownMenuLabel>
            {shops.map((item) => (
              <DropdownMenuItem
                key={item.workspaceId}
                onSelect={() => selectWorkspace(item.workspaceId)}
              >
                <span className="truncate" dir="auto">
                  {item.workspaceName}
                </span>
                {item.workspaceId === workspaceId ? (
                  <CheckIcon className="ms-auto text-money-text" aria-hidden />
                ) : null}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-action="sign-out"
          onSelect={() => {
            logout(getPathname({ href: '/', locale })).catch(() => toast.error(t('common.failed')));
          }}
        >
          <LogOutIcon className="rtl:-scale-x-100" aria-hidden />
          {t('common.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SimulatedBadge({ className }: { className?: string }) {
  const t = useTranslations('shell');
  const { workspace } = useWorkspace();
  if (!workspace.isSimulated) return null;
  return (
    <Tooltip content={t('simulatedHint')}>
      <Badge tone="truth" data-badge="simulated" className={className} tabIndex={0}>
        <FlaskConicalIcon aria-hidden />
        {t('simulated')}
      </Badge>
    </Tooltip>
  );
}

function MobileNav() {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-ms-1.5 lg:hidden"
          aria-label={t('open')}
          data-menu="nav"
        >
          <MenuIcon aria-hidden />
        </Button>
      </DialogTrigger>
      <SheetContent
        side="start"
        className="max-w-72 scrollbar-thin gap-6 overflow-y-auto p-4"
        aria-describedby={undefined}
      >
        <DialogTitle asChild>
          <span className="px-1">
            <Logo />
          </span>
        </DialogTitle>
        <NavLinks onNavigate={() => setOpen(false)} />
        <div className="mt-auto grid gap-3">
          <ShopLink />
          <div className="flex items-center justify-between border-t pt-3">
            <LiveIndicator className="px-1" />
            <span className="flex items-center">
              <LocaleSwitcher />
              <ThemeToggle />
            </span>
          </div>
        </div>
      </SheetContent>
    </Dialog>
  );
}

function Header() {
  const pathname = usePathname();
  const { workspace } = useWorkspace();
  const [alerts, setAlerts] = useState(false);
  const page: NavItem | undefined = NAV.flatMap(
    (section): readonly NavItem[] => section.items,
  ).find((item) => isOn(pathname, item.href));
  const filtered = Boolean(page?.period || page?.model);
  useFiltersInUrl(filtered);
  const filters = filtered ? (
    <>
      {page?.period ? <PeriodPicker /> : null}
      {page?.model ? <ModelFilter /> : null}
    </>
  ) : null;
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-7">
        <MobileNav />
        <Link
          href="/overview"
          className="hidden shrink-0 rounded-md outline-offset-4 sm:block lg:hidden"
          aria-label={workspace.name}
        >
          <LogoMark />
        </Link>
        <HeaderClock />
        <SimulatedBadge className="hidden xl:inline-flex" />
        <div className="ms-auto flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1.5 md:flex">{filters}</div>
          <LiveIndicator className="mx-2 hidden 2xl:inline-flex" />
          <AlertsMenu open={alerts} onOpenChange={setAlerts} />
          <LocaleSwitcher compact className="max-sm:hidden" />
          <ThemeToggle className="max-sm:hidden" />
          <UserMenu />
        </div>
      </div>
      {filtered || workspace.isSimulated ? (
        <div
          className={cn(
            'flex h-12 items-center gap-1.5 border-t px-3 sm:px-7 md:hidden',
            !filtered && 'h-9',
          )}
        >
          {filters}
          <SimulatedBadge className="ms-auto" />
        </div>
      ) : null}
    </header>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations('nav');
  const { workspace } = useWorkspace();
  return (
    <div className="min-h-dvh lg:ps-58">
      <a
        href="#content"
        className="fixed start-3 top-3 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:translate-y-0"
      >
        {t('skip')}
      </a>
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-58 scrollbar-thin flex-col gap-6 overflow-y-auto border-e bg-card px-3 py-4 lg:flex">
        <Link href="/live" className="rounded-md px-2 outline-offset-2">
          <Logo />
        </Link>
        <NavLinks />
        <div className="mt-auto grid gap-3">
          <ShopLink />
          <p
            className="w-fit max-w-full truncate px-2.5 text-xs text-muted-foreground"
            dir="auto"
            title={workspace.name}
          >
            {workspace.name}
          </p>
        </div>
      </aside>
      <Header />
      <main id="content" className="mx-auto max-w-[92rem] px-3 pt-5 pb-14 sm:px-7 sm:pt-6">
        <Suspense>{children}</Suspense>
      </main>
      <OrderDrawer />
    </div>
  );
}

function Connected({ children }: { children: ReactNode }) {
  const { workspaceId } = useWorkspace();
  return (
    <RealtimeProvider workspaceId={workspaceId} key={workspaceId}>
      <DemoClockProvider>
        <Suspense>
          <Shell>{children}</Shell>
        </Suspense>
      </DemoClockProvider>
    </RealtimeProvider>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <WorkspaceProvider fallback={<ShellSkeleton />}>
        <Connected>{children}</Connected>
      </WorkspaceProvider>
    </AuthGuard>
  );
}
