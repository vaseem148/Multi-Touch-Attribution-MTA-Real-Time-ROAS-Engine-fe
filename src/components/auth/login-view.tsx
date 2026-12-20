'use client';

import { Loader2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { LocaleSwitcher, ThemeToggle } from '@/components/layout/controls';
import { Logo } from '@/components/layout/logo';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Segmented } from '@/components/ui/tabs';
import { Link, useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { AuthSession } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { DEMO_PASSWORD } from '@/lib/config';
import { useHealth } from '@/lib/queries';
import { DemoLogin } from './demo-login';

/** A same-site path from ?next=, never an absolute URL. */
function nextPath(): string | null {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !/^\/[/\\]/.test(next) ? next : null;
}

export function LoginView() {
  const t = useTranslations('login');
  const auth = useAuth();
  const router = useRouter();
  const signedIn = auth.status === 'authenticated';
  // A visitor with an open session goes straight in; so does everybody who has just signed in.
  useEffect(() => {
    if (signedIn) router.replace(nextPath() ?? '/live');
  }, [signedIn, router]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-ink">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="rounded-md outline-offset-4">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 content-center items-start gap-x-16 gap-y-12 px-4 py-8 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-12">
        <section aria-labelledby="demo-title">
          <h1
            id="demo-title"
            className="text-3xl leading-10 font-semibold text-balance ltr:tracking-tight"
          >
            {t('demoTitle')}
          </h1>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-pretty text-muted-foreground">
            {t('demoBody')}
          </p>
          <SeedProgress />
          <DemoLogin className="mt-6 max-w-lg" />
          <p className="mt-4 text-[13px] text-muted-foreground">
            {t.rich('demoPassword', {
              password: () => (
                <code dir="ltr" className="rounded-sm bg-secondary px-1.5 py-0.5 text-xs">
                  {DEMO_PASSWORD}
                </code>
              ),
            })}
          </p>
        </section>
        <AccountForm />
      </main>
    </div>
  );
}

/** After a cold start the API writes the demo data first. Say so instead of failing to sign in. */
function SeedProgress() {
  const t = useTranslations('login');
  const { data } = useHealth();
  if (data?.seed.state !== 'running') return null;
  return (
    <div role="status" className="mt-5 max-w-lg rounded-lg border bg-card p-3.5 text-sm">
      <p>{t('seeding', { percent: Math.round(data.seed.percent) })}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <div className="h-full rounded-full bg-truth" style={{ width: `${data.seed.percent}%` }} />
      </div>
    </div>
  );
}

function AccountForm() {
  const t = useTranslations('login');
  const auth = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', workspace: '' });
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const register = mode === 'register';

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (register) {
        auth.startSession(
          await api<AuthSession>('/auth/register', {
            method: 'POST',
            body: {
              name: form.name,
              email: form.email,
              password: form.password,
              workspaceName: form.workspace || null,
            },
          }),
        );
      } else await auth.login(form.email, form.password);
    } catch (problem) {
      setError(problem);
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="own-title" className="rounded-2xl border panel p-5 sm:p-7">
      <h2 id="own-title" className="text-lg font-semibold">
        {register ? t('registerTitle') : t('title')}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {register ? t('registerSubtitle') : t('subtitle')}
      </p>
      <Segmented
        className="mt-4"
        label={t('mode')}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
        }}
        options={[
          { value: 'login', label: t('submit') },
          { value: 'register', label: t('register') },
        ]}
      />
      <form className="mt-5 grid grid-cols-1 gap-4" onSubmit={(event) => void onSubmit(event)}>
        {register ? (
          <>
            <Field label={t('name')} htmlFor="name">
              <Input
                id="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={set('name')}
              />
            </Field>
            <Field label={t('workspace')} htmlFor="workspace" hint={t('workspaceHint')}>
              <Input
                id="workspace"
                autoComplete="organization"
                required
                minLength={2}
                maxLength={80}
                value={form.workspace}
                onChange={set('workspace')}
              />
            </Field>
          </>
        ) : null}
        <Field label={t('email')} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={set('email')}
            dir="ltr"
          />
        </Field>
        <Field
          label={t('password')}
          htmlFor="password"
          hint={register ? t('passwordHint') : undefined}
        >
          <Input
            id="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={register ? 8 : 1}
            value={form.password}
            onChange={set('password')}
            dir="ltr"
          />
        </Field>
        <Problem error={error} />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {register ? t('register') : t('submit')}
        </Button>
      </form>
    </section>
  );
}
