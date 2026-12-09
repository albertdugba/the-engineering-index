// Link-preview images for every page that isn't a write-up: home, the main sections, each company
// and each topic. Write-ups have their own in ../[slug].png.ts.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntries, isIncident } from '../../../lib/entries';
import { allCompanies } from '../../../lib/companies';
import { feedFiltered, feedItems, feedSources } from '../../../lib/feed';
import { DOMAINS, DOMAIN_KEYS } from '../../../lib/taxonomy';
import { SITE } from '../../../lib/site';
import { clamp, companyLogo, renderOg, type OgInput } from '../../../lib/og';

const fmt = (n: number) => n.toLocaleString('en-GB');
const plural = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;
const DOMAIN_LINE = 'AI · Fintech · Ops · Cloud · Data · Security';

export const getStaticPaths = (async () => {
  const entries = await getEntries();
  const incidents = entries.filter(isIncident);
  const companies = allCompanies(entries);
  const base = { siteName: SITE.name, footer: new URL(SITE.url).host };

  const pages: { slug: string; input: OgInput | (() => Promise<OgInput>) }[] = [
    {
      slug: 'home',
      input: {
        ...base,
        label: 'Engineering index',
        title: SITE.tagline,
        subtitle: clamp(SITE.description, 150),
        facts: [plural(entries.length, 'write-up', 'write-ups'), plural(feedSources.length, 'blog', 'blogs')],
      },
    },
    {
      slug: 'library',
      input: {
        ...base,
        label: 'Library',
        title: 'Engineering write-ups, summarised',
        subtitle:
          'Postmortems, architecture, scaling and migrations from real teams, each with the key lessons pulled out.',
        facts: [plural(entries.length, 'write-up', 'write-ups'), DOMAIN_LINE],
      },
    },
    {
      slug: 'postmortems',
      input: {
        ...base,
        label: 'Postmortems',
        incident: true,
        title: 'What broke, why, and what changed',
        subtitle: 'An index of public incident postmortems with root cause, impact, duration and severity.',
        facts: [
          plural(incidents.length, 'incident', 'incidents'),
          plural(new Set(incidents.map((e) => e.data.company)).size, 'company', 'companies'),
        ],
      },
    },
    {
      slug: 'feed',
      input: {
        ...base,
        label: 'Feed',
        title: 'New from company engineering blogs',
        subtitle: `Posts from ${feedSources.length} engineering blogs, gathered daily and tagged by topic.`,
        facts: [plural(feedItems.length, 'post', 'posts'), 'Updated daily'],
      },
    },
    {
      slug: 'companies',
      input: {
        ...base,
        label: 'Companies',
        title: 'How the best engineering teams work',
        subtitle: `Write-ups and blog posts from ${companies.length} companies, from Cloudflare and Stripe to AWS and GitHub.`,
        facts: [plural(companies.length, 'company', 'companies'), DOMAIN_LINE],
      },
    },
    {
      slug: 'about',
      input: {
        ...base,
        label: 'About',
        title: `About ${SITE.name}`,
        subtitle: 'How write-ups are chosen and summarised, and how to suggest a post.',
        facts: ['Every entry links to the original'],
      },
    },
    ...companies.map((c) => ({
      slug: `company-${c.slug}`,
      input: async (): Promise<OgInput> => ({
        ...base,
        label: 'Company',
        kicker: c.name,
        logo: await companyLogo(c.slug),
        title: `${c.name} engineering`,
        subtitle: 'Postmortems, architecture and engineering write-ups, summarised with the key lessons.',
        facts: [
          ...(c.entries ? [plural(c.entries, 'write-up', 'write-ups')] : []),
          ...(c.posts ? [plural(c.posts, 'blog post', 'blog posts')] : []),
        ],
      }),
    })),
    ...DOMAIN_KEYS.map((d) => ({
      slug: `topic-${d}`,
      input: {
        ...base,
        label: 'Topic',
        title: `${DOMAINS[d].label} engineering`,
        subtitle: DOMAINS[d].description,
        facts: [
          plural(entries.filter((e) => e.data.domains.includes(d)).length, 'write-up', 'write-ups'),
          plural(feedFiltered(d).length, 'blog post', 'blog posts'),
        ],
      },
    })),
  ];
  return pages.map((p) => ({ params: { slug: p.slug }, props: { input: p.input } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { input } = props as { input: OgInput | (() => Promise<OgInput>) };
  const png = await renderOg(typeof input === 'function' ? await input() : input);
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
};
