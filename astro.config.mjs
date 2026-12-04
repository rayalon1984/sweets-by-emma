// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import { heldMedia } from './src/lib/heldMedia.ts';
import { pruneUnreferencedMedia } from './src/lib/pruneMedia.ts';

export default defineConfig({
  integrations: [
    heldMedia(),
    {
      // Held products have no page; this also removes their photos and videos from the build.
      name: 'prune-unreferenced-media',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const removed = pruneUnreferencedMedia(fileURLToPath(dir));
          if (removed.length) logger.info(`removed ${removed.length} files no page uses: ${removed.join(', ')}`);
        },
      },
    },
  ],
  // GitHub Pages project site: https://rayalon1984.github.io/sweets-by-emma/
  site: 'https://rayalon1984.github.io',
  base: '/sweets-by-emma',
  i18n: {
    defaultLocale: 'he',
    locales: ['he', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
