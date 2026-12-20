'use client';

import { useQueryClient } from '@tanstack/react-query';
import { UserMinusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/confirm';
import { Locked, Problem, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Member, Role } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { useMembers, useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

const ROLES = ['owner', 'analyst', 'viewer'] as const satisfies readonly Role[];
/** Everybody signs in to the demo with these three, so losing one would lock all visitors out. */
const isDemoAccount = (member: Member) => member.email.endsWith('@nisba.demo');

export function MembersTab() {
  const t = useTranslations('settings.members');
  const tc = useTranslations('common');
  const { workspace, isOwner } = useWorkspace();
  const members = useMembers();
  return (
    <>
      <Card>
        <CardHeader title={t('title')} note={t('note')} />
        <CardContent>
          <QueryView query={members}>
            {(list) => {
              const owners = list.filter((member) => member.role === 'owner').length;
              return (
                <ul className="divide-y">
                  {list.map((member) => (
                    <MemberRow
                      key={member.userId}
                      member={member}
                      lastOwner={member.role === 'owner' && owners === 1}
                    />
                  ))}
                </ul>
              );
            }}
          </QueryView>
          {isOwner && !workspace.isSimulated ? null : (
            <Locked className="mt-3 border-t pt-3">
              {isOwner ? t('demoLocked') : tc('ownerOnly')}
            </Locked>
          )}
        </CardContent>
      </Card>
      {isOwner ? <AddMember /> : null}
    </>
  );
}

function MemberRow({ member, lastOwner }: { member: Member; lastOwner: boolean }) {
  const t = useTranslations('settings.members');
  const tr = useTranslations('roles');
  const format = useFormat();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { workspace, workspaceId, isOwner } = useWorkspace();
  const path = `/workspaces/${workspaceId}/members/${member.userId}`;
  const self = member.userId === user?.id;
  const locked = lastOwner || (workspace.isSimulated && isDemoAccount(member));

  /** Whoever changes or removes themselves sees another app afterwards. */
  const refreshSelf = async () => {
    if (self) await queryClient.invalidateQueries({ queryKey: ['me'] });
  };
  const change = useWsMutation(
    (role: Role) => api<Member>(path, { method: 'PATCH', body: { role } }),
    self ? undefined : ['members'],
  );
  const remove = useWsMutation(async () => {
    await api(path, { method: 'DELETE' });
    toast.success(t('removed', { name: member.name }));
    await refreshSelf();
  }, ['members']);

  return (
    <li className="py-3.5 first:pt-0 last:pb-0" data-member={member.email}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
          style={{ background: member.color }}
        >
          {[...member.name][0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 basis-44">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="truncate" dir="auto">
              {member.name}
            </span>
            {self ? <Badge tone="outline">{t('you')}</Badge> : null}
          </p>
          <p className="flex flex-wrap gap-x-3 text-xs leading-5 text-muted-foreground">
            <bdi dir="ltr" className="min-w-0 truncate">
              {member.email}
            </bdi>
            <span>{t('since', { date: format.dateYear(member.joinedAt) })}</span>
          </p>
        </div>
        {isOwner && !locked ? (
          <div className="flex items-center gap-2">
            <NativeSelect
              aria-label={t('roleOf', { name: member.name })}
              value={member.role}
              disabled={change.isPending}
              onChange={(event) => {
                const role = event.target.value as Role;
                change.mutate(role, {
                  onSuccess: () => {
                    toast.success(t('changed', { name: member.name, role: tr(role) }));
                    void refreshSelf();
                  },
                });
              }}
              className="w-32"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {tr(role)}
                </option>
              ))}
            </NativeSelect>
            <ConfirmButton
              action="remove-member"
              title={t('removeTitle', { name: member.name })}
              body={<p>{self ? t('removeSelf') : t('removeBody')}</p>}
              confirm={t('remove', { name: member.name })}
              confirmVariant="destructive"
              variant="ghost"
              size="icon-sm"
              aria-label={t('remove', { name: member.name })}
              onConfirm={() => remove.mutateAsync(undefined)}
            >
              <UserMinusIcon aria-hidden />
            </ConfirmButton>
          </div>
        ) : (
          <Badge>{tr(member.role)}</Badge>
        )}
      </div>
      <p className="mt-1 text-[13px] leading-5 text-muted-foreground sm:ps-12">
        {t(`can.${member.role}`)}
      </p>
      {isOwner && lastOwner && !workspace.isSimulated ? (
        <Locked className="mt-1.5 sm:ps-12">{t('lastOwner')}</Locked>
      ) : null}
      <Problem error={change.error} className="mt-2 sm:ps-12" />
    </li>
  );
}

function AddMember() {
  const t = useTranslations('settings.members');
  const tr = useTranslations('roles');
  const id = useId();
  const { workspaceId } = useWorkspace();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('analyst');
  const add = useWsMutation(
    (body: { email: string; role: Role }) =>
      api<Member>(`/workspaces/${workspaceId}/members`, { method: 'POST', body }),
    ['members'],
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate(
      { email: email.trim(), role },
      {
        onSuccess: (member) => {
          toast.success(t('added', { name: member.name }));
          setEmail('');
        },
      },
    );
  };
  return (
    <Card>
      <CardHeader title={t('addTitle')} note={t('addNote')} />
      <CardContent>
        <form
          onSubmit={submit}
          data-form="member"
          className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,1fr)_10rem_auto]"
        >
          <Field label={t('email')} htmlFor={`${id}email`}>
            <Input
              id={`${id}email`}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              dir="ltr"
              autoComplete="off"
            />
          </Field>
          <Field label={t('role')} htmlFor={`${id}role`}>
            <NativeSelect
              id={`${id}role`}
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {ROLES.map((option) => (
                <option key={option} value={option}>
                  {tr(option)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Button type="submit" disabled={add.isPending} data-action="add-member">
            {t('add')}
          </Button>
        </form>
        <p className="mt-2.5 text-[13px] leading-5 text-muted-foreground">{t(`can.${role}`)}</p>
        <Problem error={add.error} className="mt-2" />
      </CardContent>
    </Card>
  );
}
