import { describe, expect, it } from 'vitest';
import { weekday } from '../src/lib/dates';
import { coversOccurrence, dataCovers, needsSuggestion, type Occurrence } from '../src/lib/holidays';
import {
  campaignDraft,
  issueMarker,
  parseCampaign,
  renderCampaignFile,
  renderIssue,
  weekendDraft,
  withoutOpenIssues,
} from '../scripts/campaigns/templates';

const hanukkah: Occurrence = { key: 'Chanukah', first: '2027-12-24', last: '2028-01-01' };
const roshHashana: Occurrence = { key: 'Rosh Hashana', first: '2027-10-02', last: '2027-10-03' };
const shavuot: Occurrence = { key: 'Shavuot', first: '2027-06-11', last: '2027-06-11' };
const all = [shavuot, roshHashana, hanukkah];

describe('needsSuggestion', () => {
  const keys = (today: string, campaigns = [] as Parameters<typeof needsSuggestion>[1]) =>
    needsSuggestion(all, campaigns, today).map((o) => o.key);

  it('starts suggesting 21 days before the holiday', () => {
    expect(keys('2027-12-02')).toEqual([]); // 22 days away
    expect(keys('2027-12-03')).toEqual(['Chanukah']); // 21 days away
  });

  it('still suggests on later days, so a missed run is not a missed holiday', () => {
    expect(keys('2027-12-17')).toEqual(['Chanukah']); // 7 days away
  });

  it('stops when there is less than a week of notice', () => {
    expect(keys('2027-12-18')).toEqual([]);
  });

  it('is quiet once a campaign exists for that holiday', () => {
    expect(keys('2027-12-03', [{ holiday: 'Chanukah', start: '2027-12-22', end: '2028-01-01' }])).toEqual([]);
  });

  it('is not silenced by last year’s campaign or an unrelated one', () => {
    expect(
      keys('2027-12-03', [
        { holiday: 'Chanukah', start: '2026-12-02', end: '2026-12-12' },
        { slug: 'weekend-sale', name_he: 'מבצע סוף שבוע', start: '2027-12-23', end: '2027-12-24' },
      ]),
    ).toEqual(['Chanukah']);
  });
});

describe('coversOccurrence', () => {
  // The management page does not keep the `holiday` field, so her own campaigns are matched by name too.
  const window = { start: '2027-09-22', end: '2027-10-01' };

  it('matches the short English name', () => {
    expect(coversOccurrence({ slug: 'rosh-hashana', ...window }, roshHashana)).toBe(true);
  });

  it('matches the Hebrew holiday name', () => {
    expect(coversOccurrence({ slug: 'sale', name_he: 'מארזים לראש השנה', ...window }, roshHashana)).toBe(true);
  });

  it('accepts either spelling of Hanukkah in the short name', () => {
    expect(coversOccurrence({ slug: 'chanukah', start: '2027-12-22', end: '2027-12-30' }, hanukkah)).toBe(true);
  });

  it('ignores a campaign at the right time that names no holiday', () => {
    expect(
      coversOccurrence({ slug: 'sale', name_he: 'מבצע של שבועיים', start: '2027-06-01', end: '2027-06-10' }, shavuot),
    ).toBe(false);
  });
});

describe('dataCovers', () => {
  const items = [{ date: '2027-12-31', title: 'Chanukah: 8 Candles' }];
  it('is false when the holiday files are about to run out', () => {
    expect(dataCovers(items, '2027-09-01')).toBe(true);
    expect(dataCovers(items, '2027-11-20')).toBe(false);
  });
});

describe('campaignDraft', () => {
  it('promotes 21 days before the holiday and ends with it', () => {
    const d = campaignDraft(hanukkah);
    expect(d).toMatchObject({
      slug: 'hanukkah',
      holiday: 'Chanukah',
      promote_from: '2027-12-03',
      start: '2027-12-22',
      end: '2028-01-01',
    });
    expect(d.extra_order_dates).toEqual(['2027-12-24', '2027-12-31']); // the two Fridays
  });

  it('opens a Friday holiday eve for orders', () => {
    const d = campaignDraft(roshHashana);
    expect(d.end).toBe('2027-10-01');
    expect(d.extra_order_dates).toContain('2027-10-01');
  });

  it('never opens a festival day or a Shabbat', () => {
    const d = campaignDraft(hanukkah, new Set(['2027-12-31']));
    expect(d.extra_order_dates).toEqual(['2027-12-24']);
    expect(campaignDraft(shavuot).extra_order_dates.every((x) => weekday(x) === 5)).toBe(true);
    expect(campaignDraft(shavuot).extra_order_dates).not.toContain('2027-06-11');
  });

  it('leaves Fridays closed over the summer: nine open Fridays is her call, not a default', () => {
    expect(campaignDraft({ key: 'Summer', first: '2027-07-01', last: '2027-08-31' }).extra_order_dates).toEqual([]);
  });

  it('has a template for every occasion', () => {
    for (const key of ['Tu BiShvat', 'Purim', 'Pesach', 'Shavuot', 'Rosh Hashana', 'Chanukah', 'Summer'] as const) {
      const d = campaignDraft({ key, first: '2027-07-01', last: '2027-07-08' });
      expect(d.name_he && d.banner_he).toBeTruthy();
      expect(d.promote_from <= d.start && d.start <= d.end).toBe(true);
    }
  });
});

describe('weekendDraft', () => {
  it('covers the coming Thursday and Friday and opens the Friday', () => {
    expect(weekendDraft('2027-12-05')).toMatchObject({
      promote_from: '2027-12-06',
      start: '2027-12-09',
      end: '2027-12-10',
      extra_order_dates: ['2027-12-10'],
    });
  });
});

describe('ready-to-paste file and issue', () => {
  const draft = campaignDraft(hanukkah);
  const file = renderCampaignFile(draft);

  it('once pasted, silences the suggestion it came from', () => {
    const parsed = parseCampaign(file, '2027-12-22-hanukkah.md');
    expect(parsed).toMatchObject({ holiday: 'Chanukah', slug: 'hanukkah', start: '2027-12-22', end: '2028-01-01' });
    expect(coversOccurrence(parsed!, hanukkah)).toBe(true);
  });

  it('reads a file saved by the management page', () => {
    const saved = "---\nname_he: סופגניות\nstart: '2027-12-22'\nend: 2027-12-30\n---\n";
    expect(parseCampaign(saved, '2027-12-22-chanukah.md')).toEqual({
      slug: 'chanukah',
      name_he: 'סופגניות',
      start: '2027-12-22',
      end: '2027-12-30',
    });
  });

  it('ignores a file without dates', () => {
    expect(parseCampaign('Campaign files live here.', 'README.md')).toBeUndefined();
  });

  it('puts the file, its path and a draft warning in the issue', () => {
    const issue = renderIssue(hanukkah, draft);
    expect(issue.title).toContain('24.12.2027');
    expect(issue.body).toContain(issueMarker(hanukkah));
    expect(issue.body).toContain('src/content/campaigns/2027-12-22-hanukkah.md');
    expect(issue.body).toContain(file);
    expect(issue.body).toContain('טיוטה');
  });

  it('does not open the same holiday twice, but does open it next year', () => {
    const opened = [renderIssue(hanukkah, draft).body];
    const nextYear: Occurrence = { key: 'Chanukah', first: '2028-12-12', last: '2028-12-20' };
    expect(withoutOpenIssues([hanukkah, nextYear], opened)).toEqual([nextYear]);
  });
});
