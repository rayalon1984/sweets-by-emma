# Campaign automation (maintainer notes)

Emma's guide is `docs/campaigns.md`.

| What | Where |
|---|---|
| Holiday dates (Hebcal, Israel schedule), committed per year | `src/data/holidays/<year>.json` |
| Lookup and "needs a suggestion today" logic | `src/lib/holidays.ts` |
| Festival days closed to orders (generated, do not edit) | `src/data/holidays/festivals.json`, used by `src/lib/orderDates.ts` |
| Suggested copy and dates (**drafts for Rotem to approve**) | `scripts/campaigns/templates.ts` |
| Daily job: rebuild, refresh holidays, open ideas | `.github/workflows/daily.yml` |

```sh
node scripts/campaigns/suggest.ts                     # dry run, prints only
node scripts/campaigns/suggest.ts --today 2027-12-03  # as if it were that day
node scripts/campaigns/suggest.ts --templates         # every template with its next dates
node scripts/campaigns/fetch-holidays.ts              # refresh this year and the next two
```

`--create` opens real issues through `gh`; the Action uses it.

## Setup

- No deploy secret: `.github/workflows/daily.yml` builds and publishes to GitHub Pages itself.
- Issues use the built-in `GITHUB_TOKEN`; no other secret is needed.
- The schedule runs only once the workflow is on `main`. Run it by hand from the Actions tab to test.

## Rules

- An idea opens when a holiday is 7 to 21 days away and no campaign covers it.
- A campaign covers a holiday if its dates are near it and its `holiday` field, short name or Hebrew
  name points to that holiday. The management page has no `holiday` field, so a campaign saved there
  is recognised by name.
- One issue per holiday per year, labelled `campaign-idea`. A closed issue is not reopened.
- Weekend sales are never suggested automatically.
