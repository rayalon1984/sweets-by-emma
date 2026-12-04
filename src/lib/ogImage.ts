// Share-preview images (1200x630), composed at build time with sharp. Text is drawn as vector paths from the
// bundled brand fonts, so the result does not depend on which fonts the build machine has installed.
import { openSync, type Font } from 'fontkit';
import path from 'node:path';
import sharp from 'sharp';
import { toVisualOrder, wrapLines } from './textLayout';

const W = 1200;
const H = 630;
const PHOTO_W = 750;
const PANEL_W = W - PHOTO_W;
const CREAM = '#FAF6F0'; // --cream
const CHOC = '#2E1E17'; // --choc
const GOLD = '#C99738'; // --gold, lines only

const fromRoot = (p: string) => path.resolve(process.cwd(), p);

let fontCache: Font[] | undefined;
const fonts = () =>
  (fontCache ??= ['hebrew', 'latin', 'latin-ext'].map(
    (subset) =>
      openSync(fromRoot(`node_modules/@fontsource/heebo/files/heebo-${subset}-500-normal.woff`)) as Font,
  ));

const fontFor = (char: string) => fonts().find((f) => f.hasGlyphForCodePoint(char.codePointAt(0)!));

/** Drops what the fonts cannot draw (niqqud marks, emoji) so no empty boxes appear. */
const drawable = (text: string) => [...text].filter((c) => !/\p{Mn}/u.test(c) && fontFor(c)).join('').replace(/\s+/g, ' ').trim();

function measure(text: string, size: number): number {
  return [...text].reduce((sum, c) => {
    const font = fontFor(c)!;
    return sum + (font.glyphForCodePoint(c.codePointAt(0)!).advanceWidth * size) / font.unitsPerEm;
  }, 0);
}

function linePaths(line: string, centre: number, baseline: number, size: number): string {
  let x = centre - measure(line, size) / 2;
  return [...toVisualOrder(line)]
    .map((c) => {
      const font = fontFor(c)!;
      const glyph = font.glyphForCodePoint(c.codePointAt(0)!);
      const scale = size / font.unitsPerEm;
      const d = glyph.path.toSVG();
      const out = d ? `<path transform="translate(${x.toFixed(1)} ${baseline}) scale(${scale} ${-scale})" d="${d}"/>` : '';
      x += glyph.advanceWidth * scale;
      return out;
    })
    .join('');
}

/** Largest size at which the title fits in three lines of the panel. */
function layoutTitle(title: string, maxWidth: number) {
  for (const size of [52, 46, 40, 34, 28]) {
    const lines = wrapLines(title, maxWidth, (s) => measure(s, size));
    if (lines.length <= 3 && lines.every((l) => measure(l, size) <= maxWidth)) return { size, lines };
  }
  return { size: 28, lines: wrapLines(title, maxWidth, (s) => measure(s, 28)).slice(0, 3) };
}

/** The whole photo, never a hard crop: the leftover area is a blurred fill of the same photo. */
async function photoPane(photoPath: string, width: number): Promise<Buffer> {
  const source = await sharp(fromRoot(photoPath)).rotate().toBuffer();
  const backdrop = await sharp(source).resize(width, H, { fit: 'cover' }).blur(28).modulate({ brightness: 0.8 }).toBuffer();
  const whole = await sharp(source).resize(width, H, { fit: 'inside' }).toBuffer();
  return sharp(backdrop).composite([{ input: whole }]).toBuffer();
}

export interface OgOptions {
  /** One of her real photos, relative to the repo root or absolute. Omit for a logo-only card. */
  photoPath?: string;
  title?: string;
}

export async function renderOg({ photoPath, title }: OgOptions): Promise<Buffer> {
  const panelLeft = photoPath ? PHOTO_W : 0;
  const panelWidth = photoPath ? PANEL_W : W;
  const centre = panelLeft + panelWidth / 2;
  const text = title ? layoutTitle(drawable(title), panelWidth - 60) : undefined;
  const lineHeight = text ? Math.round(text.size * 1.25) : 0;
  const textHeight = text ? text.lines.length * lineHeight + 40 : 0; // 40 = gold rule and its spacing

  const logo = await sharp(fromRoot('public/brand/logo.png'))
    .resize({ width: 380, height: Math.min(520, H - 80 - textHeight), fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  const top = Math.round((H - logo.info.height - textHeight) / 2);

  const layers: sharp.OverlayOptions[] = [];
  if (photoPath) layers.push({ input: await photoPane(photoPath, PHOTO_W), left: 0, top: 0 });
  layers.push({ input: logo.data, left: Math.round(centre - logo.info.width / 2), top });
  if (text) {
    const ruleY = top + logo.info.height + 18;
    const lines = text.lines
      .map((line, i) => linePaths(line, centre, ruleY + 22 + text.size + i * lineHeight, text.size))
      .join('');
    layers.push({
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
          `<rect x="${centre - 40}" y="${ruleY}" width="80" height="4" rx="2" fill="${GOLD}"/>` +
          `<g fill="${CHOC}">${lines}</g></svg>`,
      ),
      left: 0,
      top: 0,
    });
  }

  // A palette PNG keeps a photographic card under the size where WhatsApp drops the preview.
  return sharp({ create: { width: W, height: H, channels: 3, background: CREAM } })
    .composite(layers)
    .png({ palette: true, quality: 85, effort: 8, compressionLevel: 9 })
    .toBuffer();
}
