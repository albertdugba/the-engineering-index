// One social preview image per entry (/og/<entry-id>.png), plus /og/default.png for every other page.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntries, formatDate, isIncident, type Entry } from '../../lib/entries';
import { DIFFICULTIES, DOMAINS, KINDS, SEVERITIES } from '../../lib/taxonomy';
import { SITE } from '../../lib/site';
import { clamp, renderOg, type OgInput } from '../../lib/og';

export const getStaticPaths = (async () => {
  const entries = await getEntries();
  return [
    { params: { slug: 'default' }, props: { entry: undefined, count: entries.length } },
    ...entries.map((entry) => ({ params: { slug: entry.id }, props: { entry, count: entries.length } })),
  ];
}) satisfies GetStaticPaths;

function forEntry(e: Entry): OgInput {
  const { data } = e;
  const facts = data.incident
    ? [
        formatDate(data.incident.date, 'day'),
        ...(data.incident.duration ? [data.incident.duration] : []),
        `${SEVERITIES[data.incident.severity].label} severity`,
      ]
    : [formatDate(data.publishedAt), DIFFICULTIES[data.difficulty].label, ...data.domains.slice(0, 2).map((d) => DOMAINS[d].label)];
  return {
    siteName: SITE.name,
    label: KINDS[data.kind].label,
    incident: isIncident(e),
    kicker: data.company,
    title: clamp(data.title, 110),
    subtitle: clamp(data.tldr, 150),
    facts,
  };
}

export const GET: APIRoute = async ({ props }) => {
  const { entry, count } = props as { entry?: Entry; count: number };
  const input: OgInput = entry
    ? forEntry(entry)
    : {
        siteName: SITE.name,
        label: 'Library',
        incident: true,
        title: SITE.tagline,
        subtitle: 'Curated postmortems, incident reports and engineering practices from the companies running the world’s systems.',
        facts: [`${count} curated posts`, 'AI · ML · Fintech · Ops · Cloud · Data'],
      };
  const png = await renderOg(input);
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
};
