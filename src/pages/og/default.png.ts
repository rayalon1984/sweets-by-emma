// /og/default.png: preview for pages that are not a single product. Logo only, so no themed
// custom cake ever ends up as the face of the whole site.
import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/ogImage';

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await renderOg({})), { headers: { 'Content-Type': 'image/png' } });
