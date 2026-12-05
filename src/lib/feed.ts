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

/** Products of this category share one horizontal carousel, placed where the first of them would be. */
export const RAIL_CATEGORY = 'cakes';

export type FeedEntry<P, C> = { kind: 'item'; item: FeedItem<P, C> } | { kind: 'rail'; products: P[] };

/** Collapses every RAIL_CATEGORY product into one rail entry, at the position of the first one. */
export function groupRail<P extends FeedProduct, C>(items: FeedItem<P, C>[]): FeedEntry<P, C>[] {
  const isRail = (i: FeedItem<P, C>) => i.kind === 'product' && i.product.data.category === RAIL_CATEGORY;
  const products = items.filter(isRail).map((i) => (i as { product: P }).product);
  const entries: FeedEntry<P, C>[] = [];
  let railPlaced = false;
  for (const item of items) {
    if (isRail(item)) {
      if (!railPlaced) entries.push({ kind: 'rail', products });
      railPlaced = true;
    } else {
      entries.push({ kind: 'item', item });
    }
  }
  return entries;
}

/** Order of the sections on the "all" view, as Rotem set it. Categories not listed follow after. */
export const SECTION_ORDER = ['party-sets', 'event-trays', 'designed-cakes', 'cakes'] as const;

/**
 * Visible campaigns with their products, then the sections in SECTION_ORDER, then any other category,
 * then featured products, then the rest, all by sort, then the idea card.
 */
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
  for (const section of SECTION_ORDER) sorted.filter((p) => p.data.category === section).forEach(place);
  sorted.filter((p) => p.data.featured).forEach(place);
  sorted.forEach(place);

  items.push({ kind: 'idea' });
  return items;
}
