import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublic } from '../lib/feed';
import { pick } from '../lib/i18n';
import { withBase } from '../lib/base';
import type { Locale } from '../lib/whatsapp';

export type Product = CollectionEntry<'products'>;
export type Campaign = CollectionEntry<'campaigns'>;

export const publicProducts = async (): Promise<Product[]> =>
  (await getCollection('products', (p) => isPublic(p.data, import.meta.env.DEV))).sort((a, b) => a.data.sort - b.data.sort);

export const allCampaigns = (): Promise<Campaign[]> => getCollection('campaigns');

export const galleryEntries = async () =>
  (await getCollection('gallery')).sort((a, b) => (b.data.date ?? '').localeCompare(a.data.date ?? ''));

export const homePath = (locale: Locale) => withBase(locale === 'he' ? '/' : '/en/');
export const productPath = (locale: Locale, id: string) => `${homePath(locale)}p/${id}/`;
export const productTitle = (locale: Locale, p: Product) => pick(locale, p.data.title_he, p.data.title_en);
