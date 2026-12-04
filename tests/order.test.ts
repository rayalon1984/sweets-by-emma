import { describe, expect, it } from 'vitest';
import { hasWhatsApp, ideaLink, orderLink, pickupDates } from '../src/lib/order';

const settings = { whatsapp: '050-000-0000', order_days: [0, 1, 2, 3, 4], default_lead_days: 3, closed_dates: [] as string[] };
// 2026-12-06 is a Sunday.
const SUN = '2026-12-06';

describe('pickup dates', () => {
  it('uses the default lead days when the product has none', () => {
    expect(pickupDates({ today: SUN, settings, campaigns: [] })[0]).toBe('2026-12-09');
  });

  it('uses the product lead days when set', () => {
    expect(pickupDates({ today: SUN, settings, campaigns: [], leadDays: 7 })[0]).toBe('2026-12-13');
  });

  it('opens campaign extra dates and keeps closed dates shut', () => {
    const dates = pickupDates({
      today: SUN,
      settings: { ...settings, closed_dates: ['2026-12-09'] },
      campaigns: [{ promote_from: '2026-12-01', start: '2026-12-04', end: '2026-12-12', extra_order_dates: ['2026-12-11'] }],
    });
    expect(dates.slice(0, 3)).toEqual(['2026-12-10', '2026-12-11', '2026-12-13']);
  });

  it('falls back to Sunday-Thursday and 3 days when settings are left empty', () => {
    const dates = pickupDates({ today: SUN, settings: { whatsapp: '', order_days: [] }, campaigns: [] });
    expect(dates.slice(0, 3)).toEqual(['2026-12-09', '2026-12-10', '2026-12-13']);
  });

  it('reaches at least eight weeks ahead, so party orders can be planned', () => {
    const dates = pickupDates({ today: SUN, settings, campaigns: [] });
    expect(dates.at(-1)! >= '2027-01-31').toBe(true);
  });
});

describe('whatsapp links', () => {
  const order = { locale: 'he' as const, product: 'עוגה', date: '2026-12-09', name: 'דנה' };

  it('knows when the number is not set', () => {
    expect(hasWhatsApp('')).toBe(false);
    expect(hasWhatsApp('  ')).toBe(false);
    expect(hasWhatsApp(undefined)).toBe(false);
    expect(hasWhatsApp('050-000-0000')).toBe(true);
  });

  it('builds no order link without a number', () => {
    expect(orderLink('', order)).toBeNull();
  });

  it('builds a wa.me order link to the international number', () => {
    const link = new URL(orderLink(settings.whatsapp, order)!);
    expect(link.origin + link.pathname).toBe('https://wa.me/972500000000');
    expect(link.searchParams.get('text')).toBe('היי אמה, אני דנה\nאשמח להזמין: עוגה\nלתאריך: 09.12.2026');
  });

  it('builds an idea link in the visitor language, or none without a number', () => {
    expect(ideaLink('', 'he')).toBeNull();
    expect(new URL(ideaLink('0500000000', 'en')!).searchParams.get('text')).toMatch(/^Hi Emma, I have an idea/);
    expect(new URL(ideaLink('0500000000', 'he')!).searchParams.get('text')).toMatch(/^היי אמה, יש לי רעיון/);
  });
});
