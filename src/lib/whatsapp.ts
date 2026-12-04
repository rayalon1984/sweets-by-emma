export type Locale = 'he' | 'en';

export interface OrderRequest {
  locale: Locale;
  product: string;
  date: string; // YYYY-MM-DD
  quantity?: string;
  name: string;
  notes?: string;
  url?: string;
}

/** Israeli local numbers (05x...) become international (9725x...) as wa.me requires. */
export function normalizeIsraeliNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('972')) return digits;
  if (digits.startsWith('0')) return '972' + digits.slice(1);
  return digits;
}

function formatDate(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split('-');
  return locale === 'he' ? `${d}.${m}.${y}` : `${d}/${m}/${y}`;
}

export function buildOrderMessage(o: OrderRequest): string {
  const lines =
    o.locale === 'he'
      ? [
          `היי אמה, אני ${o.name}`,
          `אשמח להזמין: ${o.product}`,
          o.quantity ? `כמות: ${o.quantity}` : '',
          `לתאריך: ${formatDate(o.date, 'he')}`,
          o.notes ? `הערות: ${o.notes}` : '',
          o.url ?? '',
        ]
      : [
          `Hi Emma, this is ${o.name}`,
          `I'd like to order: ${o.product}`,
          o.quantity ? `Quantity: ${o.quantity}` : '',
          `For: ${formatDate(o.date, 'en')}`,
          o.notes ? `Notes: ${o.notes}` : '',
          o.url ?? '',
        ];
  return lines.filter(Boolean).join('\n');
}

export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${normalizeIsraeliNumber(number)}?text=${encodeURIComponent(message)}`;
}
