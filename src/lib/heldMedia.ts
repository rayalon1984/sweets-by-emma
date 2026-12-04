// A held product (`active: false` or `hold_reason`) has no page, but Astro still copies every photo a
// content entry references into the build, and public/ is copied whole. This runs after each build:
// it deletes held files from the output, then fails the build if anything of a held product is left.
// A photo or video that public content also uses stays.
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter'; // the parser Astro itself uses
import type { AstroIntegration } from 'astro';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT = /\.(html|css|js|mjs|json|xml|txt|webmanifest|svg)$/i;
// Astro's names: <photo name>.<8 character content hash>[_<resize hash>].<ext>
const ASTRO_IMAGE = /^_astro\/(.+)\.([\w-]{8})(?:_[\w-]+)?\.(?:jpe?g|png|webp|avif|gif|tiff?|svg)$/i;

interface Entry { id: string; held: boolean; files: string[] }

const listFiles = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'))
    : [];

const hashOf = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
// The build may replace punctuation in file names, so compare letters and digits only.
const plain = (path: string) => path.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const stemOf = (path: string) => plain(basename(path, extname(path)));

/** The photos and videos each entry of a content folder points at, as paths on disk. */
function readEntries(folder: string, publicDir: string): Entry[] {
  return listFiles(folder)
    .filter((f) => f.endsWith('.md'))
    .map((name) => {
      const path = join(folder, name);
      const { frontmatter: data, content } = parseFrontmatter(readFileSync(path, 'utf8'));
      const images: string[] = [
        ...(data.photos ?? []).map((p: { src: string }) => p.src),
        ...(data.photo ? [data.photo] : []),
        ...[...content.matchAll(/!\[[^\]]*\]\(\s*<?([^)>\s]+)/g)].map((m) => decodeURI(m[1])),
      ].filter((src) => !src.includes('://'));
      const files = images.map((src) => {
        const file = resolve(dirname(path), src);
        if (!existsSync(file)) throw new Error(`${name}: cannot find ${src}, so cannot tell whether it is held`);
        return file;
      });
      const held = data.active === false || Boolean(data.hold_reason);
      if (data.video && !data.video.includes('://')) {
        const video = join(publicDir, decodeURI(data.video.split(/[?#]/)[0]));
        if (held && !existsSync(video)) throw new Error(`${name}: cannot find ${data.video}, so cannot hold it back`);
        // scripts/add-video.sh writes a poster frame next to every video.
        files.push(...[video, video.replace(/\.\w+$/, '.jpg')].filter((f) => existsSync(f)));
      }
      return {
        id: String(data.slug ?? name.replace(/\.md$/, '')),
        held,
        files,
      };
    });
}

export function removeHeldMedia(distDir: string, srcDir: string, publicDir: string): string[] {
  const products = readEntries(join(srcDir, 'content/products'), publicDir);
  const shown = [...products.filter((p) => !p.held), ...readEntries(join(srcDir, 'content/gallery'), publicDir)];
  const shownFiles = new Map(shown.flatMap((e) => e.files).map((f) => [hashOf(f), f]));

  const held = products
    .filter((p) => p.held)
    .flatMap((p) => p.files.map((file) => ({ id: p.id, file, hash: hashOf(file) })))
    .filter((h) => !shownFiles.has(h.hash));
  const heldHashes = new Set(held.map((h) => h.hash));

  const built = listFiles(distDir);
  const removed = built.filter((f) => heldHashes.has(hashOf(join(distDir, f))));
  for (const file of removed) rmSync(join(distDir, file));
  const left = built.filter((f) => !removed.includes(f));

  const problems: string[] = [];

  const text = left.filter((f) => TEXT.test(f)).map((f) => ({ f, body: readFileSync(join(distDir, f), 'utf8') }));
  for (const file of removed) {
    const name = basename(file);
    const spellings = [name, encodeURI(name), encodeURIComponent(name)].map((s) => `/${s}`);
    for (const { f, body } of text) {
      if (spellings.some((s) => body.includes(s))) problems.push(`${f} links to held file ${file}`);
    }
  }

  // Resized copies differ byte for byte, so they are found by name. Public photos with the same
  // name account for one hash each; anything beyond that came from a held photo. Files in public/
  // never become _astro copies, so they account for none.
  for (const { id, file } of held) {
    const stem = stemOf(file);
    const copies = left.filter((f) => plain(ASTRO_IMAGE.exec(f)?.[1] ?? '') === stem);
    const allowed = [...shownFiles.values()].filter((f) => !f.startsWith(join(publicDir, sep)) && stemOf(f) === stem).length;
    if (new Set(copies.map((f) => ASTRO_IMAGE.exec(f)![2])).size > allowed) {
      problems.push(`resized copies of held product ${id}: ${copies.join(', ')}`);
    }
  }

  for (const { id } of products.filter((p) => p.held)) {
    for (const f of left.filter((f) => f.startsWith(`og/${id}.`))) problems.push(`share image of held product ${id}: ${f}`);
  }

  if (problems.length) {
    const ids = [...new Set(held.map((h) => h.id))].join(', ');
    throw new Error(`Content of a held product reached the build (held: ${ids}):\n${problems.join('\n')}`);
  }
  return removed;
}

export function heldMedia(): AstroIntegration {
  let srcDir = '';
  let publicDir = '';
  return {
    name: 'held-media',
    hooks: {
      'astro:config:done': ({ config }) => {
        srcDir = fileURLToPath(config.srcDir);
        publicDir = fileURLToPath(config.publicDir);
      },
      'astro:build:done': ({ dir, logger }) => {
        const removed = removeHeldMedia(fileURLToPath(dir), srcDir, publicDir);
        if (removed.length) logger.info(`removed ${removed.length} files of held products: ${removed.join(', ')}`);
      },
    },
  };
}
