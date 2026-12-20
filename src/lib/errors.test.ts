import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import { ApiError, NetworkError } from './api/client';
import { problemCode } from './errors';

describe('problemCode', () => {
  it('names the reason that the API gave', () => {
    expect(problemCode(new ApiError(409, 'no', 'DEMO_ONLY'))).toBe('DEMO_ONLY');
  });

  it('tells a missing answer from a fault in the app', () => {
    expect(problemCode(new NetworkError())).toBe('NETWORK');
    expect(problemCode(new TypeError('x is not a function'))).toBe('UNKNOWN');
  });

  it('has a sentence for the codes that visitors meet most', () => {
    for (const code of ['NETWORK', 'UNKNOWN', 'INVALID_CREDENTIALS', 'RATE_LIMITED', 'FORBIDDEN'])
      expect(en.errors).toHaveProperty(code);
  });
});
