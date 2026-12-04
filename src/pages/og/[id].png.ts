// /og/<product id>.png: the preview WhatsApp and Instagram show for a product link.
import type { APIRoute, GetStaticPaths } from 'astro';
import { renderOg } from '../../lib/ogImage';
import { photoFile, publicProducts } from '../../lib/publicProducts';

export const getStaticPaths = (async () =>
  (await publicProducts()).map((p) => ({
    params: { id: p.id },
    props: { title: p.data.title_he, photoPath: photoFile(p.data.photos[0].src) },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await renderOg(props as { title: string; photoPath: string })), {
    headers: { 'Content-Type': 'image/png' },
  });
