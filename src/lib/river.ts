// Layout of the credit river: channels on the left, the newest orders on the right. An order draws a
// ribbon from the channel with the most credit, as wide as the order is worth, and a thin line from
// every other visit before it.
import { byCatalog } from './channels';

export interface RiverOrder {
  id: number;
  revenue: number;
  path: readonly string[];
  winner: string | null;
}

export interface Span {
  top: number;
  bottom: number;
}

export interface RiverNode extends Span {
  key: string;
}

export interface ChannelNode extends RiverNode {
  visits: number;
}

export interface OrderNode extends RiverNode {
  /** The bar at the edge of the row: its height is the value of the order. */
  bar: Span;
}

export interface Flow {
  key: string;
  order: number;
  channel: string;
  winner: boolean;
  from: Span;
  to: Span;
}

export interface River {
  channels: ChannelNode[];
  orders: OrderNode[];
  flows: Flow[];
}

export interface RiverBox {
  height: number;
  /** Room between two nodes of a column. */
  gap: number;
  /** The least height of a channel, so that its name fits. */
  channel: number;
  /** The most height of an order: a few orders do not fill the column. */
  order: number;
}

/** Stacks nodes: each gets the smallest height, the rest of the room is shared by weight. */
export function stackColumn(
  items: readonly { key: string; weight: number }[],
  { height, gap, smallest }: { height: number; gap: number; smallest: number },
): RiverNode[] {
  if (!items.length) return [];
  const room = height - gap * (items.length - 1);
  const base = Math.min(smallest, room / items.length);
  const free = Math.max(0, room - base * items.length);
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  let top = 0;
  return items.map((item) => {
    const size = base + (total > 0 ? (Math.max(0, item.weight) / total) * free : 0);
    const node = { key: item.key, top, bottom: top + size };
    top += size + gap;
    return node;
  });
}

const THIN = 1.5;
/** Orders of very different value stay visible: the smallest bar is this high. */
const LEAST = 4;

const around = (middle: number, size: number): Span => ({
  top: middle - size / 2,
  bottom: middle + size / 2,
});
const middleOf = (span: Span) => (span.top + span.bottom) / 2;

function orderNodes(orders: readonly RiverOrder[], box: RiverBox): OrderNode[] {
  if (!orders.length) return [];
  const room = (box.height - box.gap * (orders.length - 1)) / orders.length;
  const size = Math.min(box.order, room);
  const most = Math.max(...orders.map((order) => order.revenue), 1);
  return orders.map((order, index) => {
    const top = index * (size + box.gap);
    const bar = Math.max(LEAST, (Math.max(0, order.revenue) / most) * (size - 8));
    return {
      key: String(order.id),
      top,
      bottom: top + size,
      bar: around(top + size / 2, bar),
    };
  });
}

export function layoutRiver(
  visits: Readonly<Record<string, number>>,
  orders: readonly RiverOrder[],
  box: RiverBox,
): River {
  const seen = new Set(Object.keys(visits).filter((key) => visits[key] > 0));
  for (const order of orders) for (const channel of order.path) seen.add(channel);
  const channels = stackColumn(
    [...seen].sort(byCatalog).map((key) => ({ key, weight: visits[key] ?? 0 })),
    { height: box.height, gap: box.gap, smallest: box.channel },
  ).map((node) => ({ ...node, visits: visits[node.key] ?? 0 }));
  const nodes = orderNodes(orders, box);

  // Ribbons leave a channel in the sequence of the orders they reach, so they do not cross at its
  // edge. When a channel won more than its own height, its ribbons get narrower there together.
  const widths = new Map<string, number>();
  orders.forEach((order, index) => {
    const bar = nodes[index].bar;
    if (order.winner)
      widths.set(order.winner, (widths.get(order.winner) ?? 0) + bar.bottom - bar.top);
  });
  const at = new Map(channels.map((node) => [node.key, node]));
  const next = new Map<string, number>();
  const flows: Flow[] = [];
  orders.forEach((order, index) => {
    const { bar } = nodes[index];
    for (const channel of [...new Set(order.path)].sort(byCatalog)) {
      const source = at.get(channel);
      if (!source) continue;
      const winner = channel === order.winner;
      let from = around(middleOf(source), THIN);
      if (winner) {
        const wanted = widths.get(channel) ?? 1;
        const scale = Math.min(1, (source.bottom - source.top) / wanted);
        const top = next.get(channel) ?? middleOf(source) - (wanted * scale) / 2;
        const bottom = top + (bar.bottom - bar.top) * scale;
        next.set(channel, bottom);
        from = { top, bottom };
      }
      flows.push({
        key: `${order.id}:${channel}`,
        order: order.id,
        channel,
        winner,
        from,
        to: winner ? bar : around(middleOf(bar), THIN),
      });
    }
  });
  // Thin flows first: the wide ones lie on top.
  flows.sort((a, b) => Number(a.winner) - Number(b.winner));
  return { channels, orders: nodes, flows };
}

/**
 * Distance between two dots on a stream of `length` pixels, so that the stream carries one dot per
 * visit of the last hour. More than `most` would be a solid line, so the stream stops there.
 */
export function dotGap(length: number, visits: number, most = 36): number {
  return visits > 0 ? length / Math.min(visits, most) : 0;
}
