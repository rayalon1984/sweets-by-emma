import { describe, expect, it } from 'vitest';
import { formatDay, leadText, priceText, videoPoster } from '../src/lib/cards';

describe('card text', () => {
  it('shows "from" with the price', () => {
    expect(priceText('he', 120)).toBe('החל מ-₪120');
    expect(priceText('en', 120)).toBe('from ₪120');
  });

  it('shows price on request when there is no price', () => {
    expect(priceText('he', undefined)).toBe('מחיר לפי הזמנה');
    expect(priceText('en', undefined)).toBe('Price on request');
  });

  it('words the lead time correctly for 0, 1, 2 and more days', () => {
    expect(leadText('he', 4)).toBe('להזמין 4 ימים מראש');
    expect(leadText('he', 2)).toBe('להזמין יומיים מראש');
    expect(leadText('he', 1)).toBe('להזמין יום מראש');
    expect(leadText('he', 0)).toBe('אפשר להזמין מהיום להיום');
    expect(leadText('en', 1)).toBe('Order 1 day ahead');
    expect(leadText('en', 3)).toBe('Order 3 days ahead');
    expect(leadText('en', 0)).toBe('Same-day orders welcome');
  });

  it('names the weekday and date of a pickup day without timezone drift', () => {
    // 2026-12-06 is a Sunday.
    expect(formatDay('en', '2026-12-06')).toBe('Sunday, 6 December');
    expect(formatDay('he', '2026-12-06')).toContain('ראשון');
    expect(formatDay('he', '2026-12-06')).toContain('דצמבר');
  });

  it('finds the poster frame next to a feed video', () => {
    expect(videoPoster('/videos/babka.mp4')).toBe('/videos/babka.jpg');
    expect(videoPoster('/videos/babka.MP4')).toBe('/videos/babka.jpg');
  });
});
