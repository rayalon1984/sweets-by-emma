import type { Locale } from './whatsapp';

export const dirOf = (l: Locale) => (l === 'he' ? 'rtl' : 'ltr');

/** English text falls back to Hebrew when she has not filled it yet. */
export function pick(l: Locale, he: string, en?: string): string {
  return l === 'en' && en ? en : he;
}

export const ui = {
  he: { from: 'החל מ-', priceOnRequest: 'מחיר לפי הזמנה', order: 'אני רוצה כזה', daysAhead: (n: number) => `להזמין ${n} ימים מראש` },
  en: { from: 'from ', priceOnRequest: 'Price on request', order: 'I want this', daysAhead: (n: number) => `Order ${n} days ahead` },
} as const;
