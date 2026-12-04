import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import festivals from '../src/data/holidays/festivals.json';
import { festivalDates, type HolidayItem } from '../src/lib/holidays';
import { isOrderable, nextOrderableDates, type OrderRules } from '../src/lib/orderDates';

const rules: OrderRules = { orderDays: [0, 1, 2, 3, 4], leadDays: 3, closedDates: [], extraDates: [] };
const TODAY = '2027-10-01';

describe('festival days and orders', () => {
  it('closes a festival that falls on a normal order day', () => {
    expect(isOrderable('2027-10-11', TODAY, rules)).toBe(false); // Yom Kippur, a Monday
  });

  it('keeps the eve and the day after open', () => {
    expect(isOrderable('2027-10-10', TODAY, rules)).toBe(true);
    expect(isOrderable('2027-10-12', TODAY, rules)).toBe(true);
  });

  it('stays closed even when a campaign lists it as an extra day', () => {
    // Shavuot 2027 is a Friday.
    expect(isOrderable('2027-06-11', '2027-06-01', { ...rules, extraDates: ['2027-06-11'] })).toBe(false);
  });

  it('is left out of the dates a customer can pick', () => {
    expect(nextOrderableDates(TODAY, rules, 5)).toEqual([
      '2027-10-04',
      '2027-10-05',
      '2027-10-06',
      '2027-10-07',
      '2027-10-10',
    ]);
    expect(nextOrderableDates('2027-10-08', rules, 2)).toEqual(['2027-10-12', '2027-10-13']);
  });
});

describe('festivalDates', () => {
  it('is the work-forbidden days only, in order', () => {
    expect(
      festivalDates([
        { date: '2027-10-11', title: 'Yom Kippur', yomtov: true },
        { date: '2027-10-10', title: 'Erev Yom Kippur' },
        { date: '2027-04-22', title: 'Pesach I', yomtov: true },
      ]),
    ).toEqual(['2027-04-22', '2027-10-11']);
  });

  it('festivals.json matches the committed year files', () => {
    const dir = new URL('../src/data/holidays/', import.meta.url);
    const items: HolidayItem[] = readdirSync(dir)
      .filter((f) => /^\d{4}\.json$/.test(f))
      .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
    expect(festivals).toEqual(festivalDates(items));
  });
});
