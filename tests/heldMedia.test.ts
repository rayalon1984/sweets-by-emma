import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { removeHeldMedia } from '../src/lib/heldMedia';

let dir = '';
const put = (path: string, body = path) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};
const product = (name: string, extra: string) => put(`src/content/products/${name}.md`, `---\n${extra}\n---\n`);
const run = () => removeHeldMedia(join(dir, 'dist'), join(dir, 'src'), join(dir, 'public'));
const start = () => (dir = mkdtempSync(join(tmpdir(), 'sbe-')));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('held media fails closed', () => {
  it('finds a held video written with a query string, fragment or encoding', () => {
    start();
    product('held', 'active: false\nvideo: "/videos/my%20cake.mp4?v=2#t=1"');
    put('public/videos/my cake.mp4');
    put('dist/videos/my cake.mp4', 'public/videos/my cake.mp4');
    run();
    expect(existsSync(join(dir, 'dist/videos/my cake.mp4'))).toBe(false);
  });

  it('fails when a held video cannot be found', () => {
    start();
    product('held', 'active: false\nvideo: /videos/typo.mp4');
    expect(run).toThrow(/held\.md: cannot find/);
  });

  it('does not let a public video poster excuse a resized copy of a held photo', () => {
    start();
    product('held', 'active: false\nphotos:\n  - src: ../../assets/cake.jpg');
    product('shown', 'video: /videos/cake.mp4');
    put('src/assets/cake.jpg');
    put('public/videos/cake.mp4');
    put('public/videos/cake.jpg');
    put('dist/_astro/cake.AAAAAAAA_Z1.webp');
    expect(run).toThrow(/resized copies of held product held/);
  });
});
