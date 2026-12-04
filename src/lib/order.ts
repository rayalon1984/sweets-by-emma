import { campaignExtraDates, type CampaignWindow } from './campaigns';
import type { ISODate } from './dates';
import { nextOrderableDates } from './orderDates';
import { buildOrderMessage, normalizeIsraeliNumber, whatsappLink, type Locale, type OrderRequest } from './whatsapp';

export interface OrderSettings {
  whatsapp?: string;
  order_days?: number[];
  default_lead_days?: number;
  closed_dates?: string[];
}

/** Every date the order sheet may offer. The management page can leave any setting empty. */
export function pickupDates(input: {
  today: ISODate;
  settings: OrderSettings;
  campaigns: CampaignWindow[];
  leadDays?: number;
}): ISODate[] {
  const { today, settings, campaigns, leadDays } = input;
  return nextOrderableDates(
    today,
    {
      orderDays: settings.order_days?.length ? settings.order_days.map(Number) : [0, 1, 2, 3, 4],
      leadDays: leadDays ?? settings.default_lead_days ?? 3,
      closedDates: settings.closed_dates ?? [],
      extraDates: campaignExtraDates(campaigns, today),
    },
    60,
    90,
  );
}

export const hasWhatsApp = (number?: string): boolean => !!number && normalizeIsraeliNumber(number) !== '';

export function orderLink(number: string | undefined, order: OrderRequest): string | null {
  return hasWhatsApp(number) ? whatsappLink(number!, buildOrderMessage(order)) : null;
}

/** The last feed card: the customer attaches their photo inside WhatsApp. */
export function ideaLink(number: string | undefined, locale: Locale): string | null {
  const message = locale === 'he' ? 'היי אמה, יש לי רעיון! הנה תמונה:' : "Hi Emma, I have an idea! Here's a photo:";
  return hasWhatsApp(number) ? whatsappLink(number!, message) : null;
}
