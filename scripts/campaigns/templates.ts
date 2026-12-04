// Suggested campaigns. Nothing here is published: a campaign exists only once Emma (or Rotem)
// creates a file in src/content/campaigns or saves one in the management page.
//
// ALL COPY BELOW IS A DRAFT FOR ROTEM TO APPROVE. No prices or discounts: those come from Emma.
import { addDays, weekday, type ISODate } from '../../src/lib/dates.ts';
import { type CampaignRef, type HolidayKey, type Occurrence } from '../../src/lib/holidays.ts';

const PROMOTE_DAYS_BEFORE = 21;
const FRIDAY = 5;

interface Template {
  slug: string;
  name_he: string;
  name_en: string;
  banner_he: string;
  banner_en: string;
  /** Campaign start, in days before the holiday's first day. */
  startBefore: number;
  /** Campaign end: the day before the holiday, or its first or last day. */
  endsOn: 'eve' | 'first' | 'last';
  note?: string;
}

export const TEMPLATES: Record<HolidayKey, Template> = {
  Chanukah: {
    slug: 'hanukkah',
    name_he: 'חנוכה',
    name_en: 'Hanukkah',
    banner_he: 'חג אורים מתוק: מזמינים עוגות ועוגיות לחנוכה',
    banner_en: 'A sweet Hanukkah: order cakes and cookies for the holiday',
    startBefore: 2,
    endsOn: 'last',
  },
  'Tu BiShvat': {
    slug: 'tu-bishvat',
    name_he: 'ט״ו בשבט',
    name_en: 'Tu BiShvat',
    banner_he: 'ט״ו בשבט מתקרב: מזמינים מתוקים לחג',
    banner_en: 'Tu BiShvat is coming: order something sweet',
    startBefore: 4,
    endsOn: 'first',
  },
  Purim: {
    slug: 'purim',
    name_he: 'משלוחי מנות לפורים',
    name_en: 'Purim gift baskets',
    banner_he: 'משלוחי מנות אפויים בבית, בהזמנה מראש',
    banner_en: 'Home-baked mishloach manot, order ahead',
    startBefore: 7,
    endsOn: 'first',
  },
  Pesach: {
    slug: 'pesach',
    name_he: 'לקראת פסח',
    name_en: 'Before Passover',
    banner_he: 'לקראת החג: מזמינים עוגות ועוגיות לשבוע שלפני פסח',
    banner_en: 'Before the holiday: cakes and cookies for the week before Passover',
    startBefore: 10,
    endsOn: 'eve',
    note: 'לא לכתוב "כשר לפסח".',
  },
  Shavuot: {
    slug: 'shavuot',
    name_he: 'שבועות',
    name_en: 'Shavuot',
    banner_he: 'שבועות מתקרב: עוגות בהזמנה לשולחן החג',
    banner_en: 'Shavuot is coming: cakes to order for the holiday table',
    startBefore: 7,
    endsOn: 'eve',
  },
  'Rosh Hashana': {
    slug: 'rosh-hashana',
    name_he: 'ראש השנה',
    name_en: 'Rosh Hashanah',
    banner_he: 'שנה טובה ומתוקה: מזמינים מראש לשולחן החג',
    banner_en: 'A sweet new year: order ahead for the holiday table',
    startBefore: 10,
    endsOn: 'eve',
  },
  Summer: {
    slug: 'summer-trays',
    name_he: 'מגשי אירוח לחופש הגדול',
    name_en: 'Summer event trays',
    banner_he: 'חופש גדול: מגשי אירוח למסיבות ולמפגשים, בהזמנה מראש',
    banner_en: 'Summer vacation: event trays for parties and get-togethers',
    startBefore: 0,
    endsOn: 'last',
  },
};

export interface CampaignDraft {
  slug: string;
  holiday?: HolidayKey;
  name_he: string;
  name_en: string;
  promote_from: ISODate;
  start: ISODate;
  end: ISODate;
  banner_he: string;
  banner_en: string;
  extra_order_dates: ISODate[];
}

/** Fridays inside the window, which includes a holiday eve that falls on Friday. */
function fridays(start: ISODate, end: ISODate, yomTov: Set<ISODate>): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (weekday(d) === FRIDAY && !yomTov.has(d)) out.push(d);
  }
  return out;
}

/** `yomTov` are festival days, which are never suggested as extra order days. */
export function campaignDraft(o: Occurrence, yomTov: Set<ISODate> = new Set()): CampaignDraft {
  const t = TEMPLATES[o.key];
  const start = addDays(o.first, -t.startBefore);
  const end = t.endsOn === 'eve' ? addDays(o.first, -1) : o[t.endsOn];
  return {
    slug: t.slug,
    holiday: o.key,
    name_he: t.name_he,
    name_en: t.name_en,
    promote_from: addDays(o.first, -PROMOTE_DAYS_BEFORE),
    start,
    end,
    banner_he: t.banner_he,
    banner_en: t.banner_en,
    extra_order_dates: o.key === 'Summer' ? [] : fridays(start, end, yomTov),
  };
}

/** A sale on the coming Thursday and Friday. Never suggested automatically. */
export function weekendDraft(today: ISODate): CampaignDraft {
  const start = addDays(today, (4 - weekday(today) + 7) % 7);
  const friday = addDays(start, 1);
  return {
    slug: 'weekend-sale',
    name_he: 'מבצע סוף שבוע',
    name_en: 'Weekend sale',
    promote_from: addDays(start, -3),
    start,
    end: friday,
    banner_he: 'מבצע סוף שבוע: ההזמנות פתוחות',
    banner_en: 'Weekend sale: orders are open',
    extra_order_dates: [friday],
  };
}

export const campaignPath = (d: CampaignDraft) => `src/content/campaigns/${d.start}-${d.slug}.md`;

export function renderCampaignFile(d: CampaignDraft): string {
  const q = (s: string) => JSON.stringify(s); // a JSON string is a valid YAML string
  return [
    '---',
    '# טיוטה: לאשר את הנוסח לפני שמפרסמים',
    `slug: ${d.slug}`,
    ...(d.holiday ? [`holiday: ${q(d.holiday)}`] : []),
    `name_he: ${q(d.name_he)}`,
    `name_en: ${q(d.name_en)}`,
    `promote_from: ${q(d.promote_from)}`,
    `start: ${q(d.start)}`,
    `end: ${q(d.end)}`,
    `banner_he: ${q(d.banner_he)}`,
    `banner_en: ${q(d.banner_en)}`,
    'products: []',
    d.extra_order_dates.length ? 'extra_order_dates:' : 'extra_order_dates: []',
    ...d.extra_order_dates.map((x) => `  - ${q(x)}`),
    '---',
    '',
  ].join('\n');
}

/** Read the few top-level fields we need from a campaign file. */
export function parseCampaign(text: string, fileName: string): CampaignRef | undefined {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (!frontmatter) return undefined;
  const field = (name: string) => {
    const raw = new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(frontmatter)?.[1].trim();
    return raw?.replace(/^(['"])(.*)\1$/, '$2') || undefined;
  };
  const start = field('start')?.slice(0, 10);
  const end = field('end')?.slice(0, 10);
  if (!start || !end) return undefined;
  const holiday = field('holiday');
  const name_he = field('name_he');
  const slug = field('slug') ?? fileName.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
  return { ...(holiday ? { holiday } : {}), slug, ...(name_he ? { name_he } : {}), start, end };
}

const shown = (d: ISODate) => d.split('-').reverse().join('.');

/** Hidden line in the issue body that stops the same holiday being opened twice. */
export const issueMarker = (o: Occurrence) => `<!-- campaign-idea:${TEMPLATES[o.key].slug}:${o.first} -->`;

export function withoutOpenIssues(occurrences: Occurrence[], issueBodies: string[]): Occurrence[] {
  return occurrences.filter((o) => !issueBodies.some((body) => body.includes(issueMarker(o))));
}

export function renderIssue(o: Occurrence, d: CampaignDraft): { title: string; body: string } {
  const t = TEMPLATES[o.key];
  const title = `רעיון למבצע: ${t.name_he} (${shown(o.first)})`;
  const body = `${issueMarker(o)}
**${t.name_he}** מתחיל ב-${shown(o.first)}, ועדיין אין מבצע באתר.

זו רק הצעה. שום דבר לא מתפרסם לבד. הנוסח הוא **טיוטה** לאישור.${t.note ? `\n\n**שימו לב:** ${t.note}` : ''}

### דרך 1: בדף הניהול ("מבצעים וחגים")

| שדה | מה לכתוב |
|---|---|
| שם קצר באנגלית | \`${d.slug}\` |
| שם המבצע | ${d.name_he} |
| מתי להתחיל לפרסם | ${shown(d.promote_from)} |
| מתי המבצע מתחיל | ${shown(d.start)} |
| מתי המבצע נגמר | ${shown(d.end)} |
| הטקסט בבאנר | ${d.banner_he} |
| ימים נוספים להזמנה | ${d.extra_order_dates.map(shown).join(', ') || 'אין'} |

### דרך 2: קובץ מוכן להדבקה

\`${campaignPath(d)}\`

\`\`\`markdown
${renderCampaignFile(d)}\`\`\`

לא רוצים מבצע לחג הזה? פשוט לסגור את ה-issue.
`;
  return { title, body };
}
