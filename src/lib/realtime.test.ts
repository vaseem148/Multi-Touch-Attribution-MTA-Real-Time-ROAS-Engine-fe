import { describe, expect, it } from 'vitest';
import { staleAfter } from './realtime';

describe('staleAfter', () => {
  it('reads only the live page again while the market moves', () => {
    expect(staleAfter({ type: 'live.tick', clock: '2026-12-21T05:55:51Z' })).toEqual(['live']);
    expect(staleAfter({ type: 'events.processed' })).toContain('orders');
  });

  it('reads everything again when credit, spend or the day changed', () => {
    for (const type of ['model.trained', 'calibration.updated', 'demo.advanced', 'resync']) {
      expect(staleAfter({ type }), type).toBeNull();
    }
  });

  it('ignores messages that carry no data', () => {
    expect(staleAfter({ type: 'pong' })).toEqual([]);
  });
});
