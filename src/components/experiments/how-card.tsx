'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

/** Three small drawings of the method: pause, expect, count. */
export function HowCard() {
  const t = useTranslations('experiments.how');
  return (
    <Card className="px-4 py-4 sm:px-5 sm:py-5">
      <h2 className="text-[15px] leading-6 font-semibold">{t('title')}</h2>
      <ol className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-8">
        <Step number={1} title={t('off')} body={t('offBody')}>
          {Array.from({ length: 12 }, (_, index) => {
            const off = [1, 6, 9].includes(index);
            return (
              <rect
                key={index}
                x={14 + (index % 6) * 16}
                y={10 + Math.floor(index / 6) * 16}
                width={13}
                height={13}
                rx={2.5}
                fill={off ? 'var(--truth)' : 'var(--secondary)'}
                stroke={off ? 'none' : 'var(--input)'}
              />
            );
          })}
        </Step>
        <Step number={2} title={t('expect')} body={t('expectBody')}>
          <Lines />
        </Step>
        <Step number={3} title={t('count')} body={t('countBody')}>
          <path
            d="M58,17L74,14L90,18L112,13V33L90,36L74,30L58,18Z"
            fill="var(--truth)"
            opacity={0.3}
          />
          <Lines />
        </Step>
      </ol>
    </Card>
  );
}

const Lines = () => (
  <g fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
    <path
      d="M10,24L26,16L42,20L58,17L74,14L90,18L112,13"
      stroke="var(--claim)"
      strokeDasharray="1 4"
    />
    <path d="M10,25L26,17L42,19L58,18L74,30L90,36L112,33" stroke="var(--foreground)" />
  </g>
);

function Step({
  number,
  title,
  body,
  children,
}: {
  number: number;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4 md:flex-col md:gap-3">
      <svg viewBox="0 0 122 46" className="h-12 w-32 shrink-0 max-sm:w-24" aria-hidden>
        {children}
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-semibold">
          <span className="me-2 font-mono text-xs text-truth-text">{number}</span>
          {title}
        </p>
        <p className="mt-1 text-[13px] leading-5 text-pretty text-muted-foreground">{body}</p>
      </div>
    </li>
  );
}
