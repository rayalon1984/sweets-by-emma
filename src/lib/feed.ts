import { visibleCampaigns } from './campaigns';
import type { ISODate } from './dates';

/** Inactive products never show. Held products show only in local dev, never on the public site. */
export function isPublic(data: { active: boolean; hold_reason?: string }, dev: boolean): boolean {
  return data.active && (dev || !data.hold_reason);
}

interface FeedProduct {
  id: string;
  data: { category: string; featured: boolean; sort: number; active: boolean; hold_reason?: string };
}

interface FeedCampaign {
  id: string;
  data: { promote_from: ISODate; start: ISODate; end: ISODate; products: { id: string }[] };
}

export type FeedItem<P, C> =
  | { kind: 'campaign'; campaign: C }
  | { kind: 'product'; product: P }
  | { kind: 'idea' };

/** Every chip a product shows under: its own category first, then any extra ones, without repeats. */
export function categoriesOf(data: { category: string; also_in?: readonly string[] }): string[] {
  return [...new Set([data.category, ...(data.also_in ?? [])])];
}

/** Visible campaigns with their products, then bestsellers, party sets, event trays, the rest, and the idea card. */
export function buildFeed<P extends FeedProduct, C extends FeedCampaign>(input: {
  products: P[];
  campaigns: C[];
  today: ISODate;
}): FeedItem<P, C>[] {
  const items: FeedItem<P, C>[] = [];
  const placed = new Set<string>();
  const place = (p: P) => {
    if (placed.has(p.id)) return;
    placed.add(p.id);
    items.push({ kind: 'product', product: p });
  };

  const byId = new Map(input.products.map((p) => [p.id, p]));
  const windows = input.campaigns.map((campaign) => ({ ...campaign.data, campaign }));
  for (const { campaign } of visibleCampaigns(windows, input.today)) {
    items.push({ kind: 'campaign', campaign });
    for (const ref of campaign.data.products) {
      const p = byId.get(ref.id);
      if (p) place(p);
    }
  }

  const sorted = [...input.products].sort((a, b) => a.data.sort - b.data.sort || a.id.localeCompare(b.id));
  sorted.filter((p) => p.data.featured).forEach(place);
  sorted.filter((p) => p.data.category === 'party-sets').forEach(place);
  sorted.filter((p) => p.data.category === 'event-trays').forEach(place);
  sorted.forEach(place);

  items.push({ kind: 'idea' });
  return items;
}
