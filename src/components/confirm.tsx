'use client';

import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

/**
 * A button for something that cannot simply be undone: it says what will happen and asks once. The
 * question stays open with the reason when the server refuses.
 */
export function ConfirmButton({
  children,
  title,
  body,
  confirm,
  onConfirm,
  action,
  variant = 'outline',
  confirmVariant = 'default',
  ...props
}: Omit<ComponentProps<typeof Button>, 'title' | 'onClick'> & {
  title: string;
  body: ReactNode;
  /** The words on the button that does it. */
  confirm: string;
  onConfirm: () => Promise<unknown>;
  /** Name for the scripts that drive the app. */
  action: string;
  confirmVariant?: ComponentProps<typeof Button>['variant'];
}) {
  const t = useTranslations('common');
  const [open, setOpen] = useState(false);
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: onConfirm,
    onSuccess: () => setOpen(false),
  });
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant={variant} data-action={action} {...props}>
          {children}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div className="mt-1 space-y-2 leading-relaxed">{body}</div>
          </DialogDescription>
        </DialogHeader>
        <Problem error={error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{t('cancel')}</Button>
          </DialogClose>
          <Button
            variant={confirmVariant}
            data-action={`${action}-confirm`}
            disabled={isPending}
            onClick={() => mutate()}
          >
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
