#!/usr/bin/env node
// Campaign ideas for holidays about three weeks away that have no campaign yet.
//   node scripts/campaigns/suggest.ts                     # dry run: print, change nothing
//   node scripts/campaigns/suggest.ts --today 2027-12-03  # dry run as if it were that day
//   node scripts/campaigns/suggest.ts --create            # open GitHub issues (the daily Action)
//   node scripts/campaigns/suggest.ts --templates         # print every template with its next dates
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { todayIL } from '../../src/lib/dates.ts';
import {
  dataCovers,
  festivalDates,
  holidayOccurrences,
  needsSuggestion,
  summerOccurrences,
  type HolidayItem,
} from '../../src/lib/holidays.ts';
import {
  campaignDraft,
  campaignPath,
  parseCampaign,
  renderCampaignFile,
  renderIssue,
  weekendDraft,
  withoutOpenIssues,
} from './templates.ts';

const LABEL = 'campaign-idea';
const ASSIGNEE = 'rayalon1984'; // Emma has no GitHub account

const { values } = parseArgs({
  options: {
    create: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    templates: { type: 'boolean', default: false },
    today: { type: 'string' },
  },
});
const today = values.today ?? todayIL();
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error('--today must be YYYY-MM-DD');
const create = values.create && !values['dry-run'];

const dataDir = new URL('../../src/data/holidays/', import.meta.url);
const items: HolidayItem[] = readdirSync(dataDir)
  .filter((f) => /^\d{4}\.json$/.test(f))
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, dataDir), 'utf8')));
if (!dataCovers(items, today)) {
  throw new Error('Holiday files are running out. Run: node scripts/campaigns/fetch-holidays.ts');
}
const year = Number(today.slice(0, 4));
const occurrences = [...holidayOccurrences(items), ...summerOccurrences([year, year + 1])];
const yomTov = new Set(festivalDates(items));

function printDraft(draft: ReturnType<typeof campaignDraft>) {
  console.log(`\n# ${campaignPath(draft)}\n${renderCampaignFile(draft)}`);
}

if (values.templates) {
  const seen = new Set<string>();
  for (const o of occurrences.filter((o) => o.first >= today).sort((a, b) => a.first.localeCompare(b.first))) {
    if (seen.has(o.key)) continue;
    seen.add(o.key);
    printDraft(campaignDraft(o, yomTov));
  }
  printDraft(weekendDraft(today));
  process.exit(0);
}

const campaignDir = new URL('../../src/content/campaigns/', import.meta.url);
const campaigns = (existsSync(campaignDir) ? readdirSync(campaignDir) : [])
  .filter((f) => f.endsWith('.md'))
  .flatMap((f) => parseCampaign(readFileSync(new URL(f, campaignDir), 'utf8'), f) ?? []);

let wanted = needsSuggestion(occurrences, campaigns, today);
const gh = (args: string[], input?: string) => execFileSync('gh', args, { encoding: 'utf8', input });

if (create && wanted.length) {
  gh(['label', 'create', LABEL, '--force', '--color', 'F28C7A', '--description', 'Campaign suggestion']);
  // Closed issues count too: closing one means "no campaign for this holiday".
  const opened: { body: string }[] = JSON.parse(
    gh(['issue', 'list', '--label', LABEL, '--state', 'all', '--limit', '500', '--json', 'body']),
  );
  wanted = withoutOpenIssues(wanted, opened.map((i) => i.body));
}

if (!wanted.length) console.log(`${today}: no campaign ideas needed.`);

for (const o of wanted) {
  const issue = renderIssue(o, campaignDraft(o, yomTov));
  if (create) {
    const url = gh(
      ['issue', 'create', '--title', issue.title, '--body-file', '-', '--label', LABEL, '--assignee', ASSIGNEE],
      issue.body,
    );
    console.log(`Opened ${url.trim()}`);
  } else {
    console.log(`\n=== DRY RUN, no issue opened ===\nTitle: ${issue.title}\nAssignee: ${ASSIGNEE}\n\n${issue.body}`);
  }
}
