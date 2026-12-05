import { describe, expect, it } from 'vitest';
import { buildFeed, categoriesOf, groupRail, isPublic } from '../src/lib/feed';

type P = Parameters<typeof buildFeed>[0]['products'][number];
const product = (id: string, data: Partial<P['data']> = {}): P => ({
  id,
  data: { category: 'cookies', featured: false, sort: 100, active: true, ...data },
});

const campaign = (id: string, products: string[], start = '2026-12-04', promote = '2026-11-15', end = '2026-12-12') => ({
  id,
  data: { promote_from: promote, start, end, products: products.map((p) => ({ id: p })) },
});

const keys = (items: ReturnType<typeof buildFeed>) =>
  items.map((i) => (i.kind === 'product' ? i.product.id : i.kind === 'campaign' ? `campaign:${i.campaign.id}` : 'idea'));

describe('public products', () => {
  it('hides inactive products everywhere', () => {
    expect(isPublic({ active: false }, true)).toBe(false);
    expect(isPublic({ active: false }, false)).toBe(false);
  });

  it('hides held products in production but shows them in dev', () => {
    expect(isPublic({ active: true, hold_reason: 'name in photo' }, false)).toBe(false);
    expect(isPublic({ active: true, hold_reason: 'name in photo' }, true)).toBe(true);
  });
});

describe('feed order', () => {
  const products = [
    product('rest-late', { sort: 90 }),
    product('rest-early', { sort: 5 }),
    product('trays', { category: 'event-trays', sort: 1 }),
    product('party', { category: 'party-sets', sort: 80 }),
    product('best-2', { featured: true, sort: 20 }),
    product('best-1', { featured: true, sort: 10 }),
    product('lotus', { category: 'cakes', sort: 50 }),
    product('designed', { category: 'designed-cakes', featured: true, sort: 10 }),
    product('apple', { category: 'cakes', sort: 40 }),
  ];

  it('goes party sets, event trays, designed cakes, cakes, then the rest (featured first), then the idea card', () => {
    expect(keys(buildFeed({ products, campaigns: [], today: '2026-12-04' }))).toEqual([
      'party', 'trays', 'designed', 'apple', 'lotus', 'best-1', 'best-2', 'rest-early', 'rest-late', 'idea',
    ]);
  });

  it('keeps each section in sort order', () => {
    const items = buildFeed({
      products: [product('a', { category: 'cakes', sort: 9 }), product('b', { category: 'cakes', sort: 1 })],
      campaigns: [],
      today: '2026-12-04',
    });
    expect(keys(items)).toEqual(['b', 'a', 'idea']);
  });

  it('puts a visible campaign and its products first, without repeating them', () => {
    const items = buildFeed({ products, campaigns: [campaign('hanukkah', ['rest-late', 'best-2'])], today: '2026-12-04' });
    expect(keys(items)).toEqual([
      'campaign:hanukkah', 'rest-late', 'best-2', 'party', 'trays', 'designed', 'apple', 'lotus', 'best-1', 'rest-early', 'idea',
    ]);
  });

  it('ignores campaigns outside their window', () => {
    const items = buildFeed({ products, campaigns: [campaign('hanukkah', ['rest-late'])], today: '2026-12-20' });
    expect(keys(items)[0]).toBe('party');
    expect(keys(items)).not.toContain('campaign:hanukkah');
  });

  it('skips campaign products that are not in the public list', () => {
    const items = buildFeed({ products: [product('a')], campaigns: [campaign('c', ['held-one', 'a'])], today: '2026-12-04' });
    expect(keys(items)).toEqual(['campaign:c', 'a', 'idea']);
  });

  it('orders several campaigns by start date', () => {
    const items = buildFeed({
      products: [],
      campaigns: [campaign('later', [], '2026-12-10'), campaign('sooner', [], '2026-12-05')],
      today: '2026-12-04',
    });
    expect(keys(items)).toEqual(['campaign:sooner', 'campaign:later', 'idea']);
  });

  it('still ends with the idea card when there are no products', () => {
    expect(keys(buildFeed({ products: [], campaigns: [], today: '2026-12-04' }))).toEqual(['idea']);
  });
});

describe('cake carousel', () => {
  const cake = (id: string, sort: number) => product(id, { category: 'cakes', sort });
  const tray = product('trays', { category: 'event-trays', sort: 1 });

  it('puts every cake into one rail at the first cake position', () => {
    const items = buildFeed({
      products: [cake('apple', 40), tray, cake('lotus', 50), cake('yeast', 70)],
      campaigns: [],
      today: '2026-12-04',
    });
    const entries = groupRail(items);
    expect(entries.map((e) => (e.kind === 'rail' ? e.products.map((p) => p.id) : (e.item.kind === 'product' ? e.item.product.id : e.item.kind))))
      .toEqual(['trays', ['apple', 'lotus', 'yeast'], 'idea']);
  });

  it('leaves the list alone when there are no cakes', () => {
    const items = buildFeed({ products: [tray], campaigns: [], today: '2026-12-04' });
    expect(groupRail(items).map((e) => e.kind)).toEqual(['item', 'item']);
  });
});

describe('chip categories', () => {
  it('lists the own category first, then extra chips, without repeats', () => {
    expect(categoriesOf({ category: 'event-trays', also_in: ['cakes', 'event-trays'] })).toEqual(['event-trays', 'cakes']);
  });
  it('works without extra chips', () => {
    expect(categoriesOf({ category: 'cookies' })).toEqual(['cookies']);
  });
});
