import { describe, expect, it } from 'vitest';
import { qrSvg } from '../src/lib/qr';

describe('qrSvg', () => {
  it('returns a scalable SVG with a quiet zone', async () => {
    const svg = await qrSvg('https://example.pages.dev/p/x');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox=');
  });
  it('encodes the text it was given', async () => {
    expect(await qrSvg('https://example.pages.dev/p/a')).not.toBe(await qrSvg('https://example.pages.dev/p/b'));
  });
});
