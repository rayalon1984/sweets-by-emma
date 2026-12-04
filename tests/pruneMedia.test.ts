import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pruneUnreferencedMedia } from '../src/lib/pruneMedia';

let dir = '';
const put = (path: string, body = 'x') => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};
const has = (path: string) => existsSync(join(dir, path));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('prune media no page points at', () => {
  it('removes held originals and videos, keeps what pages use', () => {
    dir = mkdtempSync(join(tmpdir(), 'sbe-'));
    put('_astro/cake.abc.webp');
    put('_astro/held.def.jpg');
    put('_astro/blur.ghi.webp');
    put('_astro/style.css', 'a{background:url(/_astro/blur.ghi.webp)}');
    put('videos/shown.mp4');
    put('videos/shown.jpg');
    put('videos/held.mp4');
    put('index.html', '<img src="/_astro/cake.abc.webp"><video src="/videos/shown.mp4" poster="/videos/shown.jpg">');

    const removed = pruneUnreferencedMedia(dir);

    expect(removed.sort()).toEqual(['_astro/held.def.jpg', 'videos/held.mp4']);
    expect(has('_astro/cake.abc.webp')).toBe(true);
    expect(has('_astro/blur.ghi.webp')).toBe(true);
    expect(has('videos/shown.mp4')).toBe(true);
    expect(has('_astro/held.def.jpg')).toBe(false);
  });

  it('recognises percent-encoded file names', () => {
    dir = mkdtempSync(join(tmpdir(), 'sbe-'));
    put('videos/עוגה 1.mp4');
    put('index.html', `<video src="/videos/${encodeURIComponent('עוגה 1.mp4')}">`);
    expect(pruneUnreferencedMedia(dir)).toEqual([]);
  });

  it('leaves icons and other public files alone', () => {
    dir = mkdtempSync(join(tmpdir(), 'sbe-'));
    put('apple-touch-icon.png');
    put('og/designed-cake.png');
    put('index.html', '');
    expect(pruneUnreferencedMedia(dir)).toEqual([]);
  });
});
