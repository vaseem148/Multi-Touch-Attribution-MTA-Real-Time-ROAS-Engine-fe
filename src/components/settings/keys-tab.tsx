'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GlobeIcon, PlusIcon, ServerIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/confirm';
import { CodeBlock } from '@/components/health/code-block';
import { EmptyState, Locked, Problem, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { ApiKey, KeyCreated } from '@/lib/api/types';
import { useKeys, useWsMutation, wsKey } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

const KINDS = ['public', 'secret'] as const;
const ICONS = { public: GlobeIcon, secret: ServerIcon };

/** The public demo shop records with the oldest public key that still works. */
const keyOfDemoShop = (keys: readonly ApiKey[]) =>
  keys
    .filter((key) => key.kind === 'public' && !key.revokedAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .at(0)?.id;

export function KeysTab() {
  const t = useTranslations('settings.keys');
  const tc = useTranslations('common');
  const { workspace, canEdit, isOwner } = useWorkspace();
  const keys = useKeys();
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} actions={isOwner ? <CreateKey /> : null} />
      <CardContent>
        {canEdit ? (
          <QueryView query={keys}>
            {(list) => {
              if (!list.length) return <EmptyState title={t('empty')} body={t('emptyBody')} />;
              const pinned = workspace.isSimulated ? keyOfDemoShop(list) : undefined;
              return (
                <ul className="divide-y">
                  {[...list.filter((k) => !k.revokedAt), ...list.filter((k) => k.revokedAt)].map(
                    (key) => (
                      <KeyRow key={key.id} item={key} pinned={key.id === pinned} />
                    ),
                  )}
                </ul>
              );
            }}
          </QueryView>
        ) : (
          <Locked>{t('viewer')}</Locked>
        )}
        {canEdit && !isOwner ? (
          <Locked className="mt-3 border-t pt-3">{tc('ownerOnly')}</Locked>
        ) : null}
      </CardContent>
    </Card>
  );
}

function KeyRow({ item, pinned }: { item: ApiKey; pinned: boolean }) {
  const t = useTranslations('settings.keys');
  const format = useFormat();
  const { workspaceId, isOwner } = useWorkspace();
  const Icon = ICONS[item.kind];
  const revoke = useWsMutation(async () => {
    await api(`/workspaces/${workspaceId}/keys/${item.id}`, { method: 'DELETE' });
    toast.success(t('revokedToast', { name: item.name }));
  }, ['keys']);
  return (
    <li
      data-key={item.kind}
      className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5 first:pt-0 last:pb-0"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-secondary/50">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
      </span>
      <div className={cn('min-w-0 flex-1 basis-56', item.revokedAt && 'opacity-70')}>
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span className="min-w-0 truncate" dir="auto">
            {item.name}
          </span>
          <Badge tone={item.kind === 'secret' ? 'warning' : 'outline'}>{t(item.kind)}</Badge>
        </p>
        <p className="mt-0.5 font-mono text-xs break-all text-muted-foreground">
          <bdi dir="ltr">{item.publicId}</bdi>
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs leading-5 text-muted-foreground">
          <span>{t('created', { date: format.dateYear(item.createdAt) })}</span>
          {item.revokedAt ? (
            <span className="text-critical">
              {t('revoked', { date: format.dateYear(item.revokedAt) })}
            </span>
          ) : (
            <span>
              {item.lastUsedAt
                ? t('lastUsed', { when: format.dateTime(item.lastUsedAt) })
                : t('never')}
            </span>
          )}
          {item.last4 ? <span>{t('ends', { last4: item.last4 })}</span> : null}
        </p>
        {pinned ? <Locked className="mt-1.5">{t('demoLocked')}</Locked> : null}
      </div>
      {isOwner && !item.revokedAt && !pinned ? (
        <ConfirmButton
          action="revoke-key"
          size="sm"
          confirmVariant="destructive"
          title={t('revokeTitle', { name: item.name })}
          body={<p>{t(item.kind === 'secret' ? 'revokeSecret' : 'revokePublic')}</p>}
          confirm={t('revoke')}
          onConfirm={() => revoke.mutateAsync(undefined)}
        >
          {t('revoke')}
        </ConfirmButton>
      ) : null}
    </li>
  );
}

function CreateKey() {
  const t = useTranslations('settings.keys');
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" data-action="create-key">
          <PlusIcon aria-hidden />
          {t('create')}
        </Button>
      </DialogTrigger>
      {/* A click beside the dialog must not throw away a secret that is shown only once. */}
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <NewKey onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

/** Lives only while the dialog is open, so the secret is gone from memory when it closes. */
function NewKey({ onDone }: { onDone: () => void }) {
  const t = useTranslations('settings.keys');
  const tc = useTranslations('common');
  const id = useId();
  const queryClient = useQueryClient();
  const { workspaceId } = useWorkspace();
  const [kind, setKind] = useState<ApiKey['kind']>('public');
  const [name, setName] = useState('');
  const create = useMutation({
    mutationFn: () =>
      api<KeyCreated>(`/workspaces/${workspaceId}/keys`, {
        method: 'POST',
        body: { kind, name: name.trim() },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: wsKey(workspaceId, 'keys') }),
    gcTime: 0,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  const made = create.data;
  if (made) {
    return (
      <div className="grid grid-cols-1 gap-4" data-created={made.key.kind}>
        <DialogHeader>
          <DialogTitle>{made.secret ? t('readySecret') : t('readyPublic')}</DialogTitle>
          <DialogDescription>
            {made.secret ? t('readySecretBody') : t('readyPublicBody')}
          </DialogDescription>
        </DialogHeader>
        <div>
          <p className="mb-1.5 text-xs font-medium">{t('keyId')}</p>
          <CodeBlock name="key" label={t('keyId')} code={made.key.publicId} wrap />
        </div>
        {made.secret ? (
          <div>
            <p className="mb-1.5 text-xs font-medium">{t('secretValue')}</p>
            <CodeBlock name="secret" label={t('secretValue')} code={made.secret} wrap />
          </div>
        ) : null}
        <DialogFooter>
          <Button onClick={onDone} data-action="key-done">
            {made.secret ? t('stored') : tc('close')}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4" data-form="key">
      <DialogHeader>
        <DialogTitle>{t('create')}</DialogTitle>
        <DialogDescription>{t('createNote')}</DialogDescription>
      </DialogHeader>
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium">{t('kind')}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {KINDS.map((option) => {
            const Icon = ICONS[option];
            return (
              <label
                key={option}
                className="flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring/70 hover:border-input has-checked:border-money has-checked:bg-money-soft"
              >
                <input
                  type="radio"
                  name={`${id}kind`}
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="sr-only"
                />
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  <span className="block text-sm font-medium">{t(option)}</span>
                  <span className="mt-0.5 block text-xs leading-[1.1rem] text-muted-foreground">
                    {t(`${option}Body`)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field label={t('name')} htmlFor={`${id}name`} hint={t('nameHint')}>
        <Input
          id={`${id}name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={80}
          dir="auto"
          autoComplete="off"
        />
      </Field>
      <Problem error={create.error} />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" disabled={create.isPending} data-action="create-key-confirm">
          {t('submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}
