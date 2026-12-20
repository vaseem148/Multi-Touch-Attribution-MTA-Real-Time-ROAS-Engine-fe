'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2Icon, MinusIcon, PlusIcon, ShoppingBagIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { useRegionName } from '@/components/channel';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogDescription, DialogTitle, SheetContent } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Catalog, ShopOrder } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { type BagLine, bagTotal, MAX_OF_ONE } from './bag';
import { ProductPicture } from './product-art';
import styles from './shop.module.css';
import { shopLook, useProductText, useStorefront } from './storefront';
import { deviceNumber } from './tracker';

/** The bag and the checkout in one panel. There is nothing to pay, so one form is enough. */
export function BagSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('shop.bag');
  const { lines } = useStorefront();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={cn(shopLook, 'max-w-md scrollbar-thin overflow-y-auto text-foreground')}
        data-drawer="bag"
      >
        <div className="px-5 pt-5 pb-3 sm:px-6">
          <DialogTitle className={cn(styles.display, 'text-2xl leading-8')}>
            {t('title')}
          </DialogTitle>
          <DialogDescription className="mt-1 pe-6">{t('noPayment')}</DialogDescription>
        </div>
        {lines.length ? (
          <>
            <ul className="divide-y border-y px-5 sm:px-6">
              {lines.map((line) => (
                <Line key={line.product.key} line={line} />
              ))}
            </ul>
            <Checkout lines={lines} onDone={() => onOpenChange(false)} />
          </>
        ) : (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 px-6 pb-24 text-center">
            <ShoppingBagIcon className="size-7 text-muted-foreground" aria-hidden />
            <p className={cn(styles.display, 'text-xl')}>{t('empty')}</p>
            <p className="text-sm text-muted-foreground">{t('emptyBody')}</p>
          </div>
        )}
      </SheetContent>
    </Dialog>
  );
}

export function Stepper({ line, className }: { line: BagLine; className?: string }) {
  const t = useTranslations('shop.bag');
  const { change } = useStorefront();
  const { name } = useProductText()(line.product);
  const button =
    'grid size-8 cursor-pointer place-items-center rounded-full outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <span className={cn('inline-flex items-center rounded-full border bg-card', className)}>
      <button
        type="button"
        className={button}
        aria-label={t('less', { name })}
        onClick={() => change(line.product.key, -1)}
      >
        <MinusIcon className="size-3.5" aria-hidden />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular" aria-live="polite">
        {line.quantity}
      </span>
      <button
        type="button"
        className={button}
        disabled={line.quantity >= MAX_OF_ONE}
        aria-label={t('more', { name })}
        onClick={() => change(line.product.key, 1)}
      >
        <PlusIcon className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}

function Line({ line }: { line: BagLine }) {
  const format = useFormat();
  const { name, about } = useProductText()(line.product);
  return (
    <li className="flex items-center gap-3.5 py-3.5">
      <ProductPicture
        product={line.product.key}
        tone={line.product.tone}
        className="h-20 w-17 shrink-0 rounded-lg"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-5 font-semibold">{name}</p>
        <p className="truncate text-[13px] text-muted-foreground">{about}</p>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <Stepper line={line} />
          <span className="text-sm font-semibold tabular">
            {format.money(line.product.price * line.quantity)}
          </span>
        </div>
      </div>
    </li>
  );
}

function Checkout({ lines, onDone }: { lines: BagLine[]; onDone: () => void }) {
  const t = useTranslations('shop.bag');
  const format = useFormat();
  const region = useRegionName();
  const router = useRouter();
  const { consent, empty } = useStorefront();
  const catalog = useQuery({
    queryKey: ['catalog'],
    queryFn: () => api<Catalog>('/catalog'),
    staleTime: Infinity,
  });
  const [form, setForm] = useState({ region: 'dubai', email: '', phone: '' });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const allowed = consent === 'yes';

  const order = useMutation({
    mutationFn: () =>
      api<ShopOrder>('/shop/checkout', {
        method: 'POST',
        body: {
          lines: lines.map(({ product, quantity }) => ({ product: product.key, quantity })),
          region: form.region,
          consent: allowed,
          // Without consent the order says nothing about who placed it.
          device: allowed ? deviceNumber() : null,
          email: (allowed && form.email.trim()) || null,
          phone: (allowed && form.phone.trim()) || null,
        },
      }),
    onSuccess: ({ token }) => {
      router.push(`/shop/thanks/${token}`);
      empty();
      onDone();
    },
  });

  return (
    <form
      className="grid flex-1 grid-cols-1 content-start gap-4 px-5 py-5 sm:px-6"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        order.mutate();
      }}
    >
      <Field label={t('region')} htmlFor="shop-region" hint={t('regionHint')}>
        <NativeSelect id="shop-region" value={form.region} onChange={set('region')}>
          {(catalog.data?.regions ?? [{ key: 'dubai' }]).map(({ key }) => (
            <option key={key} value={key}>
              {region(key)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {allowed ? (
        <fieldset className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
          <legend className="mb-2 text-xs leading-4 font-medium">{t('person')}</legend>
          <Input
            type="email"
            name="email"
            dir="ltr"
            autoComplete="email"
            placeholder={t('email')}
            aria-label={t('email')}
            value={form.email}
            onChange={set('email')}
            className="rtl:text-end"
          />
          <Input
            type="tel"
            name="phone"
            dir="ltr"
            autoComplete="tel"
            maxLength={40}
            placeholder={t('phone')}
            aria-label={t('phone')}
            value={form.phone}
            onChange={set('phone')}
            className="rtl:text-end"
          />
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">
            {t('personHint')}
          </p>
        </fieldset>
      ) : (
        <p className="rounded-lg border border-dashed px-3.5 py-3 text-[13px] leading-relaxed text-muted-foreground">
          {consent === 'no' ? t('refused') : t('undecided')}
        </p>
      )}
      <div className="mt-1 flex items-baseline justify-between border-t pt-4">
        <span className="text-sm text-muted-foreground">{t('total')}</span>
        <span className={cn(styles.display, 'text-2xl tabular')}>
          {format.money(bagTotal(lines))}
        </span>
      </div>
      <Problem error={order.error} />
      <Button type="submit" size="lg" data-action="checkout" disabled={order.isPending}>
        {order.isPending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {t('submit')}
      </Button>
    </form>
  );
}
