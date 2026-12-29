import type { APIRoute } from 'astro';
import { club } from '../data/site';
import { url } from '../lib/url';

// Everyone may read the site, search engines and AI tools included. If club.preview is on, every page carries a "noindex"
// tag instead, which crawlers have to be let in to see, and the sitemap isn't announced.
export const GET: APIRoute = ({ site }) =>
  new Response(['User-agent: *', 'Allow: /', ...(club.preview ? [] : ['', `Sitemap: ${new URL(url('sitemap-index.xml'), site)}`]), ''].join('\n'));
