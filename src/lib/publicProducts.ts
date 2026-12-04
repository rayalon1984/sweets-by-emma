import { getCollection } from 'astro:content';
import { isPublicProduct } from './social';

/** The products that may appear in share images, QR codes and links, in her order. */
export async function publicProducts() {
  return (await getCollection('products', (p) => isPublicProduct(p.data))).sort((a, b) => a.data.sort - b.data.sort);
}

/** The photo's file on disk. Read this, not `.src`: touching `.src` makes the build publish the original. */
export const photoFile = (image: ImageMetadata) => (image as ImageMetadata & { fsPath: string }).fsPath;
