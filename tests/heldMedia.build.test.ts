// Runs real production builds of a throwaway copy of the site, with products held the way the
// management page would hold them, and looks at every file that would be deployed.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const repo = resolve(__dirname, '..');
const site = mkdtempSync(join(tmpdir(), 'sbe-build-'));
const at = (path: string) => join(site, path);
const put = (path: string, body: string | Buffer) => {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), body);
};
const sha = (body: Buffer) => createHash('sha256').update(body).digest('hex');

// Test photos are copies of a real one with a tag appended: same picture, different file.
const photo = readFileSync(join(repo, 'src/assets/products/designed-cake-football.jpg'));
const variant = (tag: string) => Buffer.concat([photo, Buffer.from(tag)]);

const product = (name: string, extra: string, photos: string[], body = '') =>
  put(
    `src/content/products/${name}.md`,
    `---\nslug: ${name}\ntitle_he: ${name}\ncategory: cookies\n${extra}\nphotos:\n` +
      photos.map((p) => `  - src: "../../assets/products/${p}"\n    alt_he: x\n`).join('') +
      `---\n${body}\n`,
  );

const build = () =>
  new Promise<{ ok: boolean; log: string }>((done) => {
    execFile(
      process.execPath,
      [join(repo, 'node_modules/astro/bin/astro.mjs'), 'build', '--config', 'test.config.mjs'],
      // A clean environment: Vitest exports DEV=1, which would turn this into a dev-like build.
      { cwd: site, env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', ASTRO_TELEMETRY_DISABLED: '1' } },
      (error, stdout, stderr) => done({ ok: !error, log: stdout + stderr }),
    );
  });

const deployed = () =>
  readdirSync(at('dist'), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(at('dist').length + 1));

const held = {
  'src/assets/products/zz-held-later (1).jpg': variant('later'),
  'src/assets/products/zz-held-inactive.jpg': variant('inactive'),
  'src/assets/products/zz-held-body.jpg': variant('body'),
  'public/videos/zz-held.mp4': Buffer.from('held video'),
  'public/videos/zz-held.jpg': Buffer.from('held poster'),
  'public/zz-stray-copy.jpg': variant('later'), // the same photo dropped into public/
};

beforeAll(() => {
  for (const path of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    cpSync(join(repo, path), at(path), { recursive: true });
  }
  symlinkSync(join(repo, 'node_modules'), at('node_modules'));
  // Own cache, so these builds never touch the real project's content cache.
  put('test.config.mjs', "import base from './astro.config.mjs';\nexport default { ...base, cacheDir: './.cache' };\n");
  for (const [path, body] of Object.entries(held)) put(path, body);
  put('public/videos/zz-shown.mp4', 'shown video');

  product('zz-held-later', 'active: true\nhold_reason: waiting for an OK\nvideo: /videos/zz-held.mp4', [
    'zz-held-later (1).jpg',
    'designed-cake-football.jpg', // shared with a public product
  ]);
  product('zz-held-inactive', 'active: false', ['zz-held-inactive.jpg'], '![x](../../assets/products/zz-held-body.jpg)');
  product('zz-public', 'video: /videos/zz-shown.mp4', ['designed-cake-football.jpg']);
});

afterAll(() => rmSync(site, { recursive: true, force: true }));

describe('production build and held products', () => {
  it('deploys no photo or video of a held product, and keeps what public products use', async () => {
    const result = await build();
    expect(result.ok, result.log).toBe(true);
    const files = deployed();

    const heldHashes = new Set(Object.values(held).map(sha));
    expect(files.filter((f) => heldHashes.has(sha(readFileSync(at(`dist/${f}`)))))).toEqual([]);
    expect(files.filter((f) => /zz-held|zz-stray/.test(f))).toEqual([]);

    expect(files).toContain('videos/zz-shown.mp4');
    const html = readFileSync(at('dist/index.html'), 'utf8');
    const shown = [...html.matchAll(/\/(_astro\/[^\s",]+\.webp)/g)].map((m) => m[1]);
    expect(shown.some((f) => f.startsWith('_astro/designed-cake-football.'))).toBe(true);
    for (const file of shown) expect(files).toContain(file);
  }, 120_000);

  it('fails the build when a page renders a held photo', async () => {
    put(
      'src/pages/zz-leak.astro',
      `---
import { Image } from 'astro:assets';
import { getEntry } from 'astro:content';
const p = await getEntry('products', 'zz-held-later');
---
<Image src={p!.data.photos[0].src} alt="x" />
`,
    );
    const result = await build();
    expect(result.ok).toBe(false);
    expect(result.log).toContain('held');
    expect(result.log).toContain('zz-held-later');
  }, 120_000);
});
