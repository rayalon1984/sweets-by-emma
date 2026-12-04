// Pure helpers for the social layer: share links, QR targets and the link-in-bio page.
import { normalizeIsraeliNumber, type Locale } from './whatsapp';
import { withBase } from './base';

/** Fails closed: a held or inactive product gets no share image, QR code or link. */
export function isPublicProduct(p: { active: boolean; hold_reason?: string }): boolean {
  return p.active && !p.hold_reason;
}

export const homePath = (l: Locale) => withBase(l === 'he' ? '/' : '/en/');

/** Product page route, as built by src/pages/p and src/pages/en/p. */
export const productPath = (l: Locale, id: string) => withBase(`${l === 'he' ? '' : '/en'}/p/${id}`);

export const absoluteUrl = (site: URL, path: string) => new URL(path, site).href;

export function campaignPath(l: Locale, products: { id: string }[], publicIds: Set<string>): string {
  const first = products.find((p) => publicIds.has(p.id));
  return first ? productPath(l, first.id) : homePath(l);
}

/** The management page field may hold "name", "@name" or a pasted profile URL. */
export function instagramUrl(raw: string): string | undefined {
  const handle = raw
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  if (raw.includes('://') && !/instagram\.com\//i.test(raw)) return undefined;
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : undefined;
}

export function whatsappChatUrl(number: string): string | undefined {
  const digits = normalizeIsraeliNumber(number);
  return digits ? `https://wa.me/${digits}` : undefined;
}
