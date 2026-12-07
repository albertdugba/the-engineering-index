// RSS feed of curated entries, newest additions first, so readers can follow the library.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getEntries } from '../lib/entries';
import { DOMAINS, KINDS } from '../lib/taxonomy';
import { SITE } from '../lib/site';

export async function GET(context: APIContext) {
  const entries = (await getEntries()).sort(
    (a, b) =>
      b.data.addedAt.valueOf() - a.data.addedAt.valueOf() || b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf(),
  );

  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: entries.map((e) => ({
      title: `${e.data.company}: ${e.data.title}`,
      link: `/entries/${e.id}/`,
      pubDate: e.data.addedAt,
      description: e.data.incident
        ? `${e.data.tldr} Root cause: ${e.data.incident.rootCause}`
        : e.data.tldr,
      categories: [KINDS[e.data.kind].label, ...e.data.domains.map((d) => DOMAINS[d].label)],
    })),
    customData: '<language>en</language>',
  });
}
