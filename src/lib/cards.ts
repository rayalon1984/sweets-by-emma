import type { ISODate } from './dates';
import { ui } from './i18n';
import type { Locale } from './whatsapp';

export function priceText(locale: Locale, fromPrice?: number): string {
  const t = ui[locale];
  return fromPrice ? `${t.from}₪${fromPrice}` : t.priceOnRequest;
}

export function leadText(locale: Locale, days: number): string {
  if (days === 0) return locale === 'he' ? 'אפשר להזמין מהיום להיום' : 'Same-day orders welcome';
  if (days === 1) return locale === 'he' ? 'להזמין יום מראש' : 'Order 1 day ahead';
  if (days === 2 && locale === 'he') return 'להזמין יומיים מראש';
  return ui[locale].daysAhead(days);
}

/** "Sunday, 6 December" / "יום ראשון, 6 בדצמבר". Formats in UTC because ISODate is a plain calendar day. */
export function formatDay(locale: Locale, iso: ISODate): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const tag = locale === 'he' ? 'he-IL' : 'en-GB';
  const weekday = new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' }).format(date);
  const day = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date);
  return `${weekday}, ${day}`;
}

/** scripts/add-video.sh writes <name>.jpg next to <name>.mp4. */
export const videoPoster = (video: string): string => video.replace(/\.mp4$/i, '.jpg');
