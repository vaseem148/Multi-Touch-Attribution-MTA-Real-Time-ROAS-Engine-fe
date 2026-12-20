'use client';

import { useTranslations } from 'next-intl';
import { Badge, type Tone } from '@/components/ui/badge';
import type { Experiment } from '@/lib/api/types';
import { useCalmClock } from '@/lib/clock';
import { dayAt } from '@/lib/format';
import { cn } from '@/lib/utils';

const TONES: Record<Experiment['status'], Tone> = {
  draft: 'outline',
  running: 'truth',
  done: 'neutral',
  stopped: 'warning',
};

export function StatusBadge({ status }: { status: Experiment['status'] }) {
  const t = useTranslations('experiments.status');
  return (
    <Badge tone={TONES[status]} data-status={status}>
      {status === 'running' ? (
        <span className="size-1.5 rounded-full bg-truth" aria-hidden />
      ) : null}
      {t(status)}
    </Badge>
  );
}

/** The shop's calendar day. In the demo it moves with the simulated clock. */
export const useToday = () => dayAt(useCalmClock());

export function DayBar({
  done,
  total,
  className,
}: {
  done: number;
  total: number;
  className?: string;
}) {
  return (
    <span className={cn('flex gap-0.5', className)} aria-hidden>
      {Array.from({ length: total }, (_, day) => (
        <span
          key={day}
          className={cn(
            'h-2 min-w-0 flex-1 rounded-[2px]',
            day < done ? 'bg-truth' : 'bg-secondary',
          )}
        />
      ))}
    </span>
  );
}
