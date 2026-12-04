// Israeli holidays we plan campaigns around. Dates come from the committed Hebcal files in
// src/data/holidays (Israel schedule), never typed by hand. Pure functions only.
// The ".ts" extension lets the scripts in scripts/campaigns run this file with plain Node.
import { addDays, daysBetween, type ISODate } from './dates.ts';

export type HolidayKey = 'Tu BiShvat' | 'Purim' | 'Pesach' | 'Shavuot' | 'Rosh Hashana' | 'Chanukah' | 'Summer';

export interface HolidayItem {
  date: ISODate;
  title: string; // Hebcal English title
  hebrew?: string;
  yomtov?: boolean; // a work-forbidden festival day
}

export interface Occurrence {
  key: HolidayKey;
  first: ISODate;
  last: ISODate;
}

// Which Hebcal rows open and close each holiday. For Chanukah the first row is the first candle's evening.
const RULES: { key: HolidayKey; first: RegExp; last: RegExp }[] = [
  { key: 'Tu BiShvat', first: /^Tu BiShvat$/, last: /^Tu BiShvat$/ },
  { key: 'Purim', first: /^Purim$/, last: /^Purim$/ },
  { key: 'Pesach', first: /^Pesach I$/, last: /^Pesach VII$/ },
  { key: 'Shavuot', first: /^Shavuot$/, last: /^Shavuot$/ },
  { key: 'Rosh Hashana', first: /^Rosh Hashana \d{4}$/, last: /^Rosh Hashana II$/ },
  { key: 'Chanukah', first: /^Chanukah: 1 Candle$/, last: /^Chanukah: 8th Day$/ },
];

const MAX_HOLIDAY_DAYS = 10;

export function holidayOccurrences(items: HolidayItem[]): Occurrence[] {
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
  const out: Occurrence[] = [];
  for (const rule of RULES) {
    for (const start of sorted.filter((i) => rule.first.test(i.title))) {
      const end = sorted.find(
        (i) => rule.last.test(i.title) && i.date >= start.date && daysBetween(start.date, i.date) <= MAX_HOLIDAY_DAYS,
      );
      if (end) out.push({ key: rule.key, first: start.date, last: end.date });
    }
  }
  return out.sort((a, b) => a.first.localeCompare(b.first));
}

/** Work-forbidden festival days. No orders are taken for them. */
export function festivalDates(items: HolidayItem[]): ISODate[] {
  return items.filter((i) => i.yomtov).map((i) => i.date).sort();
}

/** Summer vacation is not a Hebcal holiday: July and August. */
export function summerOccurrences(years: number[]): Occurrence[] {
  return years.map((y) => ({ key: 'Summer', first: `${y}-07-01`, last: `${y}-08-31` }));
}

/** Holidays starting between today and `withinDays` from now, soonest first. */
export function upcomingHolidays(all: Occurrence[], today: ISODate, withinDays: number): Occurrence[] {
  return all
    .filter((o) => o.first >= today && daysBetween(today, o.first) <= withinDays)
    .sort((a, b) => a.first.localeCompare(b.first));
}

/** Trim a Hebcal JSON response to what we commit, so a refresh only changes the file if dates change. */
export function fromHebcal(response: {
  items: { date: string; title: string; hebrew?: string; category?: string; yomtov?: boolean }[];
}): HolidayItem[] {
  return response.items
    .filter((i) => i.category === 'holiday')
    .map(({ date, title, hebrew, yomtov }) => ({
      date: date.slice(0, 10),
      title,
      ...(hebrew ? { hebrew } : {}),
      ...(yomtov ? { yomtov: true } : {}),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The fields of an existing campaign file that tell us which holiday it is for. */
export interface CampaignRef {
  holiday?: string;
  slug?: string;
  name_he?: string;
  start: ISODate;
  end: ISODate;
}

// The management page does not keep `holiday`, so campaigns made there are recognised by name.
const ALIASES: Record<HolidayKey, { slug: RegExp; hebrew: RegExp }> = {
  'Tu BiShvat': { slug: /tu-?b[i']?-?sh[e']?vat/, hebrew: /ט"ו בשבט|טו בשבט/ },
  Purim: { slug: /purim|mishloach/, hebrew: /פורים|משלוחי? מנות/ },
  Pesach: { slug: /pesach|passover/, hebrew: /פסח/ },
  Shavuot: { slug: /shavu/, hebrew: /שבועות/ },
  'Rosh Hashana': { slug: /rosh-?ha-?shan/, hebrew: /ראש השנה/ },
  Chanukah: { slug: /h?anuk|chanuk/, hebrew: /חנוכה/ },
  Summer: { slug: /summer/, hebrew: /קיץ|החופש הגדול|חופש גדול/ },
};

export function coversOccurrence(c: CampaignRef, o: Occurrence): boolean {
  // Same time of year: it overlaps the month before the holiday or the holiday itself.
  if (c.start > o.last || c.end < addDays(o.first, -30)) return false;
  const alias = ALIASES[o.key];
  return (
    c.holiday?.toLowerCase() === o.key.toLowerCase() ||
    alias.slug.test(c.slug?.toLowerCase() ?? '') ||
    alias.hebrew.test((c.name_he ?? '').replace(/[״“”]/g, '"'))
  );
}

export const SUGGEST_DAYS_AHEAD = 21;
/** With less notice than this a campaign idea is too late to be useful. */
export const MIN_NOTICE_DAYS = 7;

/** Holidays that should get a "campaign idea" today (before checking for issues already opened). */
export function needsSuggestion(all: Occurrence[], campaigns: CampaignRef[], today: ISODate): Occurrence[] {
  return upcomingHolidays(all, today, SUGGEST_DAYS_AHEAD).filter(
    (o) => daysBetween(today, o.first) >= MIN_NOTICE_DAYS && !campaigns.some((c) => coversOccurrence(c, o)),
  );
}

/** False when the holiday files end too soon to look ahead, so the job can fail loudly. */
export function dataCovers(items: HolidayItem[], today: ISODate): boolean {
  return items.some((i) => i.date >= addDays(today, 60));
}
