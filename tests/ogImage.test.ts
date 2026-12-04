import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { renderOg } from '../src/lib/ogImage';

const photoPath = 'src/assets/products/event-trays-kibbutz.jpg';

describe('renderOg', () => {
  it('renders a 1200x630 PNG small enough for WhatsApp previews', async () => {
    const png = await renderOg({ photoPath, title: 'מגשי אירוח לאירועים' });
    const meta = await sharp(png).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['png', 1200, 630]);
    expect(png.length).toBeLessThan(600_000);
  });

  it('draws the title', async () => {
    const [a, b] = await Promise.all([renderOg({ photoPath }), renderOg({ photoPath, title: 'עוגיות' })]);
    expect(a.equals(b)).toBe(false);
  });
});
