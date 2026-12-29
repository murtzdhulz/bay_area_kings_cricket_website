import type { APIRoute } from 'astro';
import { club } from '../data/site';
import { url } from '../lib/url';

// Everyone may read the site, search engines and AI tools included. Until launch each page carries a "noindex" tag
// (club.preview), and crawlers have to be let in to see it, so nothing is blocked here. The sitemap is announced at launch.
export const GET: APIRoute = ({ site }) =>
  new Response(['User-agent: *', 'Allow: /', ...(club.preview ? [] : ['', `Sitemap: ${new URL(url('sitemap-index.xml'), site)}`]), ''].join('\n'));
