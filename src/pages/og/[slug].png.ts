import type { APIRoute, GetStaticPaths } from 'astro';
import { companySlug, getEntries, formatDate, isIncident, type Entry } from '../../lib/entries';
import { DIFFICULTIES, DOMAINS, KINDS, SEVERITIES } from '../../lib/taxonomy';
import { SITE } from '../../lib/site';
import { clamp, companyLogo, renderOg, type OgInput } from '../../lib/og';

export const getStaticPaths = (async () => {
  const entries = await getEntries();
  return entries.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}) satisfies GetStaticPaths;

// Everything on the card says this is our summary of the company's own write-up, so a share on
// X, LinkedIn or Slack can't be mistaken for the original post.
async function forEntry(e: Entry): Promise<OgInput> {
  const { data } = e;
  const kind = KINDS[data.kind].label;
  const facts = data.incident
    ? [
        formatDate(data.incident.date, 'day'),
        ...(data.incident.duration ? [clamp(data.incident.duration, 28)] : []),
        `${SEVERITIES[data.incident.severity].label} severity`,
      ]
    : [
        formatDate(data.publishedAt),
        DIFFICULTIES[data.difficulty].label,
        ...data.domains.slice(0, 1).map((d) => DOMAINS[d].label),
      ];
  return {
    siteName: SITE.name,
    label: 'Summary',
    incident: isIncident(e),
    kicker: `${kind} by ${data.company}`,
    logo: await companyLogo(companySlug(data.company)),
    title: clamp(data.title, 100),
    subtitle: clamp(data.tldr, 140),
    facts,
    footer: 'Summary + key lessons',
  };
}

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg(await forEntry((props as { entry: Entry }).entry));
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
};
