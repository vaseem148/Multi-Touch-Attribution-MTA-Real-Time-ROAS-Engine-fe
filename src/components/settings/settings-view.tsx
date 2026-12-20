'use client';

import {
  BellIcon,
  CoinsIcon,
  EraserIcon,
  InfoIcon,
  KeyRoundIcon,
  SplitIcon,
  StoreIcon,
  UsersIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useEffect, useRef } from 'react';
import { PageHeader } from '@/components/states';
import { useUrlState } from '@/lib/url-state';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { AlertsTab } from './alerts-tab';
import { KeysTab } from './keys-tab';
import { MembersTab } from './members-tab';
import { PrivacyTab } from './privacy-tab';
import { RulesTab } from './rules-tab';
import { ShopTab } from './shop-tab';
import { SpendTab } from './spend-tab';

const TABS = [
  { key: 'shop', icon: StoreIcon, Content: ShopTab },
  { key: 'members', icon: UsersIcon, Content: MembersTab },
  { key: 'keys', icon: KeyRoundIcon, Content: KeysTab },
  { key: 'rules', icon: SplitIcon, Content: RulesTab },
  { key: 'spend', icon: CoinsIcon, Content: SpendTab },
  { key: 'alerts', icon: BellIcon, Content: AlertsTab },
  { key: 'privacy', icon: EraserIcon, Content: PrivacyTab },
] as const;

export function SettingsView() {
  const t = useTranslations('settings');
  const { workspaceId } = useWorkspace();
  const { params, patch } = useUrlState();
  const { key, Content } = TABS.find((tab) => tab.key === params.get('tab')) ?? TABS[0];

  // On a phone the sections scroll sideways, so the open one has to be brought into view.
  const open = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    open.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [key]);

  const choose = (tab: string) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (tab !== key) patch({ tab }, 'push');
  };

  return (
    <div data-settings={key}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <Notice />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7">
        <nav aria-label={t('menu')} className="min-w-0">
          {/* The negative margins match the page padding of the shell, or the page scrolls sideways. */}
          <ul className="-mx-3 scrollbar-none flex gap-1 overflow-x-auto px-3 pb-1 sm:-mx-7 sm:px-7 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {TABS.map(({ key: tab, icon: Icon }) => (
              <li key={tab} className="shrink-0">
                <a
                  ref={tab === key ? open : undefined}
                  href={`?tab=${tab}`}
                  data-tab={tab}
                  aria-current={tab === key ? 'page' : undefined}
                  onClick={choose(tab)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-muted-foreground transition-colors outline-none hover:bg-secondary/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70 lg:items-start lg:py-2.5',
                    'aria-[current=page]:border-border aria-[current=page]:bg-card aria-[current=page]:text-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0 lg:mt-0.5" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm leading-5 font-medium whitespace-nowrap">
                      {t(`tab.${tab}.title`)}
                    </span>
                    <span className="hidden text-xs leading-4 text-muted-foreground lg:block">
                      {t(`tab.${tab}.note`)}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 grid-cols-1 content-start gap-5">
          <Content key={`${workspaceId}-${key}`} />
        </div>
      </div>
    </div>
  );
}

/** What the reader cannot do here, said before they try. */
function Notice() {
  const t = useTranslations('settings');
  const { workspace, role } = useWorkspace();
  if (!workspace.isSimulated && role === 'owner') return null;
  return (
    <div
      role="note"
      className="mb-5 flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-[13px] leading-5"
    >
      <InfoIcon className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
      <div className="grid gap-1">
        {workspace.isSimulated ? <p>{t('demo')}</p> : null}
        {role === 'owner' ? null : <p>{t(`roleNote.${role}`)}</p>}
      </div>
    </div>
  );
}
