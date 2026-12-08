import type { APIRoute } from 'astro';
import { SITE } from '../lib/site';

// Everything is public. The sitemap lists every page; the search index and preview images
// stay crawlable so link previews (X, LinkedIn, Slack...) can fetch them.
export const GET: APIRoute = () =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /pagefind/',
      '',
      `Sitemap: ${new URL('/sitemap-index.xml', SITE.url)}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
