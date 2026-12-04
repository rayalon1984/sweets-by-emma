// Astro copies every image a content entry references into the build, and public/videos is copied
// whole. A held product has no page, but its files would still be downloadable. This removes any
// photo or video that no built page points at. Runs at build time only.
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const MEDIA = /\.(jpe?g|png|webp|avif|gif|heic|heif|tiff?|mp4|webm|mov)$/i;
const TEXT = /\.(html|css|js|mjs|json|xml|txt|webmanifest|svg)$/i;

export function pruneUnreferencedMedia(distDir: string): string[] {
  const files = readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(distDir, join(e.parentPath, e.name)).split(sep).join('/'));

  const text = files
    .filter((f) => TEXT.test(f))
    .map((f) => readFileSync(join(distDir, f), 'utf8'))
    .join('\n');

  const removed = files.filter((file) => {
    if (!MEDIA.test(file) || !/^(_astro|videos)\//.test(file)) return false;
    const name = file.slice(file.lastIndexOf('/') + 1);
    const spellings = [name, encodeURI(name), encodeURIComponent(name), name.replace(/&/g, '&amp;').replace(/'/g, '&#39;')];
    return !spellings.some((s) => text.includes(`/${s}`));
  });

  for (const file of removed) rmSync(join(distDir, file));
  return removed;
}
