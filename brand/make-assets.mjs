// Rebuilds every logo-derived file from the original in this folder. Run from the repo root:
//   node brand/make-assets.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { encodeIco } from '../src/lib/ico.ts';

const SOURCE = 'brand/00_Sweets_by_Emma_Logo.jpg';
const CREAM = '#FAF6F0'; // --cream
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

// The artwork has no white of its own, so every white area (including the gaps) is background.
// Alpha grows with distance from white; edge pixels have the white mixed back out of their colour.
const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const rgba = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, o = 0; i < data.length; i += 3, o += 4) {
  const distance = 255 - Math.min(data[i], data[i + 1], data[i + 2]);
  const a = Math.min(1, Math.max(0, (distance - 10) / 120));
  if (a === 0) continue;
  for (let k = 0; k < 3; k++) {
    rgba[o + k] = Math.min(255, Math.max(0, Math.round((data[i + k] - 255 * (1 - a)) / a)));
  }
  rgba[o + 3] = Math.round(a * 255);
}

/** Bounding box of solid pixels between two rows, with a little padding. */
function bounds(fromRow, toRow) {
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let y = fromRow; y < toRow; y++)
    for (let x = 0; x < info.width; x++)
      if (rgba[(y * info.width + x) * 4 + 3] > 128) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  const pad = 8;
  return { left: left - pad, top: top - pad, width: right - left + 1 + 2 * pad, height: bottom - top + 1 + 2 * pad };
}

const full = () => sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } });
const logo = await full().extract(bounds(0, info.height)).png().toBuffer();
const mark = await full().extract(bounds(0, 1150)).png().toBuffer(); // cupcake only, above "SWEETS"

/** The mark centred on a square canvas, filling `fill` of it. */
async function square(size, fill, background = CLEAR) {
  const inner = Math.round(size * fill);
  const art = await sharp(mark).resize(inner, inner, { fit: 'contain', background: CLEAR }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: art }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

await mkdir('public/brand', { recursive: true });
await writeFile('brand/logo-transparent.png', logo);
await writeFile('brand/mark-transparent.png', mark);
await mkdir('src/assets/brand', { recursive: true });
await writeFile('src/assets/brand/mark.png', mark); // header cupcake, optimised by Astro
await writeFile('public/brand/logo.png', await sharp(logo).resize({ width: 720 }).png({ compressionLevel: 9 }).toBuffer());
await writeFile('public/brand/mark.png', await square(512, 1));

await writeFile('public/icon-192.png', await square(192, 0.94));
await writeFile('public/icon-512.png', await square(512, 0.94));
await writeFile('public/icon-maskable-512.png', await square(512, 0.68, CREAM)); // inside the safe zone
await writeFile('public/apple-touch-icon.png', await square(180, 0.82, CREAM));

const ico = await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await square(size, 1) })));
await writeFile('public/favicon.ico', encodeIco(ico));

// The pack has no vector logo, so the SVG favicon carries the real pixels.
const svgPng = (await square(128, 1)).toString('base64');
await writeFile(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${svgPng}"/></svg>\n`,
);

await writeFile(
  'public/manifest.webmanifest',
  JSON.stringify(
    {
      name: 'Sweets by Emma',
      short_name: 'Sweets by Emma',
      lang: 'he',
      dir: 'rtl',
      start_url: '/',
      display: 'standalone',
      background_color: CREAM,
      theme_color: '#2E1E17', // --choc
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ) + '\n',
);
console.log('brand assets written');
