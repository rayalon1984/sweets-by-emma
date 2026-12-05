import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// YAML turns an unquoted 2026-12-04 into a Date; the management page may write either form.
const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
);

// Chip order on the home screen. "Cakes to order" sits right after "all" so a phone shows it without scrolling the chips.
export const CATEGORIES = ['cakes', 'designed-cakes', 'party-sets', 'cookies', 'event-trays'] as const;

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      slug: z.string().optional(), // written by the management page; the file name is the real id
      title_he: z.string(),
      title_en: z.string().optional(), // English site falls back to Hebrew
      category: z.enum(CATEGORIES),
      // Extra chips that also show this product (e.g. the event trays also under cakes to order).
      also_in: z.array(z.enum(CATEGORIES)).default([]),
      from_price: z.number().int().positive().optional(), // shown as "from ₪X"; missing = "price on request"
      lead_days: z.number().int().min(0).optional(), // falls back to settings.default_lead_days
      photos: z
        .array(
          z.object({
            src: image(),
            alt_he: z.string(),
            alt_en: z.string().optional(),
          }),
        )
        .default([]), // a product can wait here without photos, but only while it is hidden (see refine below)
      video: z.string().optional(), // path under /public/videos, added with scripts/add-video.sh
      featured: z.boolean().default(false),
      sort: z.number().default(100),
      active: z.boolean().default(true),
      // Held back from the public site until something is cleared (e.g. a family's OK for a child's name).
      hold_reason: z.string().optional(),
    })
    .refine((p) => !p.active || p.photos.length > 0, {
      message: 'מוצר שמוצג באתר צריך לפחות תמונה אחת. הוסיפי תמונה או כבי את "מוצג באתר".',
      path: ['photos'],
    }),
});

const campaigns = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/campaigns' }),
  schema: z.object({
    slug: z.string().optional(),
    name_he: z.string(),
    name_en: z.string().optional(),
    holiday: z.string().optional(), // Hebcal key, e.g. "Chanukah"
    promote_from: isoDate,
    start: isoDate,
    end: isoDate,
    banner_he: z.string(),
    banner_en: z.string().optional(),
    offer_he: z.string().optional(),
    offer_en: z.string().optional(),
    products: z.array(reference('products')).default([]),
    extra_order_dates: z.array(isoDate).default([]),
  }),
});

const gallery = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/gallery' }),
  schema: ({ image }) =>
    z.object({
      slug: z.string().optional(),
      title_he: z.string(),
      title_en: z.string().optional(),
      photo: image(),
      alt_he: z.string(),
      alt_en: z.string().optional(),
      date: isoDate.optional(),
    }),
});

export const collections = { products, campaigns, gallery };
