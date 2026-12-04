import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays } from '../src/lib/dates';
import {
  fromHebcal,
  holidayOccurrences,
  summerOccurrences,
  upcomingHolidays,
  type HolidayItem,
} from '../src/lib/holidays';

// Titles and dates exactly as Hebcal (Israel schedule) returns them.
const items: HolidayItem[] = [
  { date: '2027-01-23', title: 'Tu BiShvat' },
  { date: '2027-02-21', title: 'Purim Katan' },
  { date: '2027-03-22', title: 'Erev Purim' },
  { date: '2027-03-23', title: 'Purim' },
  { date: '2027-04-21', title: 'Erev Pesach' },
  { date: '2027-04-22', title: 'Pesach I', yomtov: true },
  { date: '2027-04-28', title: 'Pesach VII', yomtov: true },
  { date: '2027-06-11', title: 'Shavuot', yomtov: true },
  { date: '2027-09-03', title: 'Rosh Hashana LaBehemot' },
  { date: '2027-10-02', title: 'Rosh Hashana 5788', yomtov: true },
  { date: '2027-10-03', title: 'Rosh Hashana II', yomtov: true },
  { date: '2027-12-24', title: 'Chanukah: 1 Candle' },
  { date: '2028-01-01', title: 'Chanukah: 8th Day' },
];

describe('holidayOccurrences', () => {
  it('turns Hebcal rows into one occurrence per holiday we campaign for', () => {
    expect(holidayOccurrences(items).map((o) => [o.key, o.first, o.last])).toEqual([
      ['Tu BiShvat', '2027-01-23', '2027-01-23'],
      ['Purim', '2027-03-23', '2027-03-23'],
      ['Pesach', '2027-04-22', '2027-04-28'],
      ['Shavuot', '2027-06-11', '2027-06-11'],
      ['Rosh Hashana', '2027-10-02', '2027-10-03'],
      ['Chanukah', '2027-12-24', '2028-01-01'], // runs into the next year's file
    ]);
  });

  it('skips a holiday whose last day is not in the data yet', () => {
    const noEnd = items.filter((i) => i.title !== 'Chanukah: 8th Day');
    expect(holidayOccurrences(noEnd).map((o) => o.key)).not.toContain('Chanukah');
  });
});

describe('summerOccurrences', () => {
  it('is July and August of each year', () => {
    expect(summerOccurrences([2027])).toEqual([{ key: 'Summer', first: '2027-07-01', last: '2027-08-31' }]);
  });
});

describe('upcomingHolidays', () => {
  const all = holidayOccurrences(items);

  it('returns holidays starting within the window, soonest first', () => {
    expect(upcomingHolidays(all, '2027-03-10', 45).map((o) => o.key)).toEqual(['Purim', 'Pesach']);
  });

  it('includes a holiday starting today and drops one that already started', () => {
    expect(upcomingHolidays(all, '2027-04-22', 10).map((o) => o.key)).toEqual(['Pesach']);
    expect(upcomingHolidays(all, '2027-04-23', 10)).toEqual([]);
  });
});

describe('fromHebcal', () => {
  it('keeps only holiday rows and the fields we use', () => {
    const response = {
      items: [
        { date: '2027-04-22', title: 'Pesach I', hebrew: 'פסח א׳', category: 'holiday', yomtov: true, link: 'x' },
        { date: '2027-04-01', title: 'Rosh Chodesh Nisan', hebrew: 'ראש חודש', category: 'roshchodesh' },
        { date: '2027-03-23', title: 'Purim', hebrew: 'פורים', category: 'holiday' },
      ],
    };
    expect(fromHebcal(response)).toEqual([
      { date: '2027-03-23', title: 'Purim', hebrew: 'פורים' },
      { date: '2027-04-22', title: 'Pesach I', hebrew: 'פסח א׳', yomtov: true },
    ]);
  });
});

describe('committed holiday files', () => {
  const dir = new URL('../src/data/holidays/', import.meta.url);
  const files = readdirSync(dir).filter((f) => /^\d{4}\.json$/.test(f)).sort();
  const data: HolidayItem[] = files.flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
  const all = holidayOccurrences(data);

  const hebrewDate = (iso: string) =>
    new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
      new Date(`${iso}T00:00:00Z`),
    );

  // Independent check of the downloaded dates against the runtime's own Hebrew calendar.
  const expected: Record<string, RegExp> = {
    'Tu BiShvat': /^15 Shevat$/,
    Purim: /^14 Adar( II)?$/,
    Pesach: /^15 Nisan$/,
    Shavuot: /^6 Sivan$/,
    'Rosh Hashana': /^1 Tishri$/,
    Chanukah: /^25 Kislev$/,
  };

  it('every holiday falls on its Hebrew calendar date', () => {
    expect(all.length).toBeGreaterThan(10);
    for (const o of all) {
      // The first candle is lit on the evening before 25 Kislev.
      const day = o.key === 'Chanukah' ? addDays(o.first, 1) : o.first;
      expect(hebrewDate(day), `${o.key} ${o.first}`).toMatch(expected[o.key]);
    }
  });

  it('has every holiday up to Rosh Hashana for each year on file', () => {
    for (const file of files) {
      const year = file.slice(0, 4);
      const keys = all.filter((o) => o.first.startsWith(year)).map((o) => o.key);
      // A year's last Chanukah may end in the following January, which needs that year's file.
      const needed = Object.keys(expected).filter((k) => k !== 'Chanukah');
      expect(keys, year).toEqual(expect.arrayContaining(needed));
    }
  });
});
