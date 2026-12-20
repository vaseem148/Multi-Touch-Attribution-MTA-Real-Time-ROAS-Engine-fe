import { describe, expect, it } from 'vitest';
import { dotGap, layoutRiver, type RiverBox, stackColumn } from './river';

const box: RiverBox = { height: 300, gap: 4, channel: 20, order: 60 };
const order = (id: number, revenue: number, path: string[], winner: string | null) => ({
  id,
  revenue,
  path,
  winner,
});

describe('stackColumn', () => {
  it('fills the column: a smallest height for everybody, the rest by weight', () => {
    const [a, b] = stackColumn(
      [
        { key: 'a', weight: 3 },
        { key: 'b', weight: 1 },
      ],
      { height: 104, gap: 4, smallest: 10 },
    );
    expect(a).toEqual({ key: 'a', top: 0, bottom: 70 });
    expect(b).toEqual({ key: 'b', top: 74, bottom: 104 });
  });

  it('shrinks the smallest height when there are too many nodes', () => {
    const nodes = stackColumn(
      Array.from({ length: 10 }, (_, index) => ({ key: String(index), weight: 0 })),
      { height: 109, gap: 1, smallest: 40 },
    );
    expect(nodes.at(-1)?.bottom).toBeCloseTo(109);
  });
});

describe('layoutRiver', () => {
  const visits = { direct: 20, tiktok: 5, email: 0 };
  const orders = [
    order(2, 200, ['tiktok', 'google_brand', 'tiktok'], 'tiktok'),
    order(1, 100, ['direct'], 'direct'),
    order(3, 50, [], null),
  ];
  const river = layoutRiver(visits, orders, box);

  it('lists channels with visits or orders, in catalog order', () => {
    expect(river.channels.map((node) => [node.key, node.visits])).toEqual([
      ['google_brand', 0],
      ['tiktok', 5],
      ['direct', 20],
    ]);
  });

  it('keeps the orders in their sequence and draws their value as a bar', () => {
    expect(river.orders.map((node) => node.key)).toEqual(['2', '1', '3']);
    const heights = river.orders.map(({ bar }) => bar.bottom - bar.top);
    expect(heights[0]).toBeCloseTo(heights[1] * 2);
    for (const node of river.orders) expect(node.bottom).toBeLessThanOrEqual(box.height);
  });

  it('draws one flow per channel of a path, the wide ones last', () => {
    expect(river.flows.map((flow) => [flow.key, flow.winner])).toEqual([
      ['2:google_brand', false],
      ['2:tiktok', true],
      ['1:direct', true],
    ]);
  });

  it('keeps a ribbon as wide as the order when the channel has room for it', () => {
    const flow = river.flows.find((item) => item.key === '1:direct');
    expect((flow?.from.bottom ?? 0) - (flow?.from.top ?? 0)).toBeCloseTo(
      (flow?.to.bottom ?? 0) - (flow?.to.top ?? 0),
    );
  });

  it('squeezes the ribbons of a channel that won more than its height', () => {
    const many = Array.from({ length: 5 }, (_, index) => order(index, 100, ['email'], 'email'));
    const { channels, flows } = layoutRiver({ email: 1, direct: 400 }, many, box);
    const email = channels.find((node) => node.key === 'email');
    expect(flows[0].from.top).toBeCloseTo(email?.top ?? -1);
    expect(flows[4].from.bottom).toBeCloseTo(email?.bottom ?? -1);
    for (let i = 1; i < flows.length; i += 1)
      expect(flows[i].from.top).toBeCloseTo(flows[i - 1].from.bottom);
  });

  it('has nothing to draw for an empty shop', () => {
    expect(layoutRiver({}, [], box)).toEqual({ channels: [], orders: [], flows: [] });
  });
});

describe('dotGap', () => {
  it('puts one dot per visit on the stream, up to a limit', () => {
    expect(dotGap(100, 4)).toBe(25);
    expect(dotGap(100, 500, 20)).toBe(5);
    expect(dotGap(100, 0)).toBe(0);
  });
});
