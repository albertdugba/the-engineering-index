import { getCollection, type CollectionEntry } from 'astro:content';
import { INCIDENT_KINDS, slugify, type Domain } from './taxonomy';

export type Entry = CollectionEntry<'entries'>;

/** All curated entries, newest publication first. */
export async function getEntries(): Promise<Entry[]> {
  const entries = await getCollection('entries');
  return entries.sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());
}

export const isIncident = (e: Entry) => INCIDENT_KINDS.includes(e.data.kind);

export const companySlug = (company: string) => slugify(company);
export const entryHref = (e: Entry) => `/entries/${e.id}/`;
export const companyHref = (company: string) => `/companies/${companySlug(company)}/`;
export const domainHref = (domain: Domain) => `/domains/${domain}/`;

/** Dates are stored as UTC midnight; format in UTC so they never shift a day. */
export function formatDate(d: Date, style: 'month' | 'day' = 'month') {
  return d.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    ...(style === 'day' ? { day: 'numeric' } : {}),
  });
}

/** Where readers should go: the original, or the archived copy once the original is gone. */
export function readLinks(e: Entry) {
  const broken = e.data.linkStatus === 'broken' && !!e.data.archiveUrl;
  return {
    primary: broken ? e.data.archiveUrl! : e.data.url,
    primaryIsArchive: broken,
    archive: e.data.archiveUrl,
    archivedOn: e.data.archiveUrl ? archiveDate(e.data.archiveUrl) : undefined,
  };
}

/** Pull the capture date out of a Wayback URL (/web/YYYYMMDDhhmmss/...). */
function archiveDate(url: string): Date | undefined {
  const m = url.match(/\/web\/(\d{4})(\d{2})(\d{2})/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : undefined;
}

/** Entries most like this one: shared company, domains and tags, best first. */
export function relatedEntries(entry: Entry, all: Entry[], limit = 3): Entry[] {
  const score = (o: Entry) =>
    (o.data.company === entry.data.company ? 3 : 0) +
    o.data.domains.filter((d) => entry.data.domains.includes(d)).length * 2 +
    o.data.tags.filter((t) => entry.data.tags.includes(t)).length +
    (o.data.kind === entry.data.kind ? 1 : 0);
  return all
    .filter((o) => o.id !== entry.id)
    .map((o) => ({ o, s: score(o) }))
    .filter(({ s }) => s > 1)
    .sort((a, b) => b.s - a.s || b.o.data.publishedAt.valueOf() - a.o.data.publishedAt.valueOf())
    .slice(0, limit)
    .map(({ o }) => o);
}

/** Companies with their entry counts, alphabetical. */
export function companies(all: Entry[]) {
  const map = new Map<string, number>();
  for (const e of all) map.set(e.data.company, (map.get(e.data.company) ?? 0) + 1);
  return [...map]
    .map(([name, count]) => ({ name, slug: companySlug(name), count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
