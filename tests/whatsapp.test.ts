import { describe, expect, it } from 'vitest';
import { buildOrderMessage, normalizeIsraeliNumber, whatsappLink } from '../src/lib/whatsapp';

describe('whatsapp', () => {
  it('turns a local Israeli number into international format', () => {
    expect(normalizeIsraeliNumber('050-123-4567')).toBe('972501234567');
    expect(normalizeIsraeliNumber('+972 50 123 4567')).toBe('972501234567');
  });

  it('builds a Hebrew message and skips empty fields', () => {
    const msg = buildOrderMessage({ locale: 'he', product: 'עוגת שמרים', date: '2026-12-09', name: 'דנה' });
    expect(msg).toBe('היי אמה, אני דנה\nאשמח להזמין: עוגת שמרים\nלתאריך: 09.12.2026');
  });

  it('builds an English message with quantity and notes', () => {
    const msg = buildOrderMessage({ locale: 'en', product: 'Cookies', date: '2026-12-09', name: 'Dana', quantity: '12', notes: 'no nuts' });
    expect(msg).toContain('Quantity: 12');
    expect(msg).toContain('Notes: no nuts');
    expect(msg).toContain('For: 09/12/2026');
  });

  it('encodes the message into a wa.me link', () => {
    expect(whatsappLink('0501234567', 'היי')).toBe('https://wa.me/972501234567?text=%D7%94%D7%99%D7%99');
  });
});
