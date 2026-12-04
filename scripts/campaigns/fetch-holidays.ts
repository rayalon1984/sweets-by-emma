#!/usr/bin/env node
// Refresh the committed holiday files from Hebcal (Israel schedule):
//   node scripts/campaigns/fetch-holidays.ts            # this year and the next two
//   node scripts/campaigns/fetch-holidays.ts 2029 2030  # specific years
// A year is written only if it contains every holiday we campaign for, so a bad answer
// from Hebcal never replaces good data.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { todayIL } from '../../src/lib/dates.ts';
import { festivalDates, fromHebcal, holidayOccurrences, type HolidayItem } from '../../src/lib/holidays.ts';

const OUT = new URL('../../src/data/holidays/', import.meta.url);
const REQUIRED = ['Tu BiShvat', 'Purim', 'Pesach', 'Shavuot', 'Rosh Hashana'];

const thisYear = Number(todayIL().slice(0, 4));
const args = process.argv.slice(2).map(Number);
const years = args.length ? args : [thisYear, thisYear + 1, thisYear + 2];

mkdirSync(OUT, { recursive: true });
for (const year of years) {
  const url = `https://www.hebcal.com/hebcal?v=1&cfg=json&year=${year}&month=x&i=on&maj=on&min=on&lg=s`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Hebcal ${year}: HTTP ${res.status}`);
  const items = fromHebcal(await res.json());
  const found = new Set(holidayOccurrences(items).map((o) => o.key));
  const missing = REQUIRED.filter((k) => !found.has(k as never));
  if (missing.length) throw new Error(`Hebcal ${year}: missing ${missing.join(', ')}; file left unchanged`);
  const body = items.map((i) => `  ${JSON.stringify(i)}`).join(',\n');
  writeFileSync(new URL(`${year}.json`, OUT), `[\n${body}\n]\n`);
  console.log(`${year}: ${items.length} holiday rows`);
}

// The festival days the order calendar closes, from every year on file. Kept small: it ships to the phone.
const allItems: HolidayItem[] = readdirSync(OUT)
  .filter((f) => /^\d{4}\.json$/.test(f))
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, OUT), 'utf8')));
const festivals = festivalDates(allItems);
writeFileSync(new URL('festivals.json', OUT), `${JSON.stringify(festivals, null, 2)}\n`);
console.log(`festivals.json: ${festivals.length} days closed to orders`);
