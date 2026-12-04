import { describe, expect, it } from 'vitest';
import { isOrderable, nextOrderableDates, type OrderRules } from '../src/lib/orderDates';
import { todayIL, weekday } from '../src/lib/dates';

const base: OrderRules = { orderDays: [0, 1, 2, 3, 4], leadDays: 3, closedDates: [], extraDates: [] };
// 2026-12-06 is a Sunday.
const SUN = '2026-12-06';

describe('order dates', () => {
  it('knows the weekday of a fixed date', () => {
    expect(weekday(SUN)).toBe(0);
  });

  it('blocks dates inside the lead time', () => {
    expect(isOrderable('2026-12-08', SUN, base)).toBe(false); // 2 days
    expect(isOrderable('2026-12-09', SUN, base)).toBe(true); // 3 days, Wednesday
  });

  it('blocks Friday and Saturday by default', () => {
    expect(isOrderable('2026-12-11', SUN, base)).toBe(false);
    expect(isOrderable('2026-12-12', SUN, base)).toBe(false);
  });

  it('opens a Friday when a campaign adds it', () => {
    expect(isOrderable('2026-12-11', SUN, { ...base, extraDates: ['2026-12-11'] })).toBe(true);
  });

  it('closed dates win over normal days and campaign extras', () => {
    const rules = { ...base, closedDates: ['2026-12-09', '2026-12-11'], extraDates: ['2026-12-11'] };
    expect(isOrderable('2026-12-09', SUN, rules)).toBe(false);
    expect(isOrderable('2026-12-11', SUN, rules)).toBe(false);
  });

  it('an extra date still respects the lead time', () => {
    expect(isOrderable('2026-12-07', SUN, { ...base, extraDates: ['2026-12-07'] })).toBe(false);
  });

  it('lists the next orderable dates in order', () => {
    expect(nextOrderableDates(SUN, base, 4)).toEqual(['2026-12-09', '2026-12-10', '2026-12-13', '2026-12-14']);
  });

  it('uses Israel time for today', () => {
    // 23:30 UTC on Dec 6 is already Dec 7 in Israel.
    expect(todayIL(new Date('2026-12-06T23:30:00Z'))).toBe('2026-12-07');
  });
});
