'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError, NetworkError } from './api/client';

/** The code of a refused request, or a word for the two ways it can fail without an answer. */
export function problemCode(error: unknown): string {
  if (error instanceof NetworkError) return 'NETWORK';
  if (error instanceof ApiError) return error.code;
  return 'UNKNOWN';
}

/** What happened and what to do, in the reader's language. Unknown codes get a general sentence. */
export function useProblem() {
  const t = useTranslations('errors');
  return useCallback(
    (error: unknown): string => {
      const code = problemCode(error);
      const key = code as Parameters<typeof t>[0];
      if (!t.has(key)) return t('UNKNOWN');
      const wait = error instanceof ApiError ? Number(error.details.retryAfter ?? 0) : 0;
      return t(key, { seconds: Math.max(1, Math.ceil(wait)) });
    },
    [t],
  );
}
