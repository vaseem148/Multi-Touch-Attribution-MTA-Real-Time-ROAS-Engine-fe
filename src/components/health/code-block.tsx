'use client';

import { CheckIcon, CopyIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { tokensOf } from '@/lib/snippets';
import { cn } from '@/lib/utils';

const TONE = { plain: undefined, text: 'text-money-text', note: 'text-muted-foreground' } as const;

/** Text to copy. Always left to right; long lines scroll inside the block, never the page. */
export function CodeBlock({
  code,
  label,
  name,
  wrap = false,
  className,
}: {
  code: string;
  label: string;
  /** For tests and links. */
  name: string;
  /** Stored data from outside: breaks anywhere instead of scrolling. */
  wrap?: boolean;
  className?: string;
}) {
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2_000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      toast.error(t('failed'));
    }
  };
  const Icon = copied ? CheckIcon : CopyIcon;
  return (
    <div dir="ltr" className={cn('relative min-w-0 rounded-lg border bg-background', className)}>
      <pre
        tabIndex={0}
        role="region"
        aria-label={label}
        data-code={name}
        className={cn(
          'scrollbar-thin overflow-auto rounded-lg py-3 ps-4 pe-12 text-left font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring/70',
          wrap && 'raw-text',
        )}
      >
        <code>
          {tokensOf(code).map(({ kind, value }, index) => (
            <span key={index} className={TONE[kind]}>
              {value}
            </span>
          ))}
        </code>
      </pre>
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => void copy()}
        data-copy={name}
        aria-label={`${t('copy')}: ${label}`}
        title={t('copy')}
        className="absolute end-2 top-2 bg-card"
      >
        <Icon className={cn(copied && 'text-good')} aria-hidden />
      </Button>
      <span role="status" className="sr-only">
        {copied ? t('copied') : ''}
      </span>
    </div>
  );
}
