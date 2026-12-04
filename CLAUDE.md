# Sweets by Emma

Phone-first site for Emma, a home pastry chef.
Read `AGENTS.md` for Astro dev-server commands.

## Hard rules
- **Only her real photos.** Never generate, stock, or AI-edit images. No placeholder pastry art.
- **No invented data.** Prices, lead days and copy come from Emma or Rotem. Missing price = "price on request".
- **Privacy (minor):** no address, no school, no surname beyond the brand. Pickup text stays generic.
  A held product lives in `held/`, outside `src/content/`. Astro emits every image of every entry in a collection, even hidden ones,
  so a held product inside the collection leaks its photos into `dist/`. Move it back to `src/content/products/` only after the issue is cleared.
  For products held directly in Pages CMS (`active: false` or `hold_reason`), every build also deletes held photos/videos from `dist/` and fails closed if any remain (`src/lib/heldMedia.ts`, wired in `astro.config.mjs`; never remove that integration).
- **IP:** character or brand themes (football clubs, Disney) appear only as past custom work, never as product names.
- **Hebrew first** (`/`, RTL), English second (`/en/`, falls back to Hebrew when a field is empty).
- Brand: "Sweets by Emma" stays in Latin letters on both sites. Tokens in `src/styles/tokens.css`.

## Where things live
- Content: `src/content/{products,campaigns,gallery}` (schema `src/content.config.ts`), settings `src/data/settings.json`.
- Shared logic (keep pure, keep tested): `src/lib/dates.ts`, `orderDates.ts`, `campaigns.ts`, `whatsapp.ts`, `i18n.ts`.
- Management page: `.pages.yml` (Pages CMS). Emma is invited by email, no GitHub account. Image paths in
  frontmatter are relative (`../../assets/products/x.jpg`) so Astro can optimize them.
- Videos: Rotem sends them; run `scripts/add-video.sh <input> <name>`, then reference `/videos/<name>.mp4`.
- Campaign-idea issues: assign to `rayalon1984` (Emma has no GitHub account).

## Checks before any commit
`npm test` and `npm run build` must pass. Check the page at 375x812 in the browser pane.
