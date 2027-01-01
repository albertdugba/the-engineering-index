import { getCollection, type CollectionEntry } from 'astro:content';
import { INCIDENT_KINDS, slugify, type Domain } from './taxonomy';
import { pickFeatured, pickLead, type HnFile } from './featured';
import hnData from '../data/hn.json';
import { parse as parseYaml } from 'yaml';
import featuredCompaniesRaw from '../data/featured-companies.yaml?raw';

export type Entry = CollectionEntry<'entries'>;

export async function getEntries(): Promise<Entry[]> {
  const entries = await getCollection('entries');
  return entries.sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());
}

const FEATURED_COMPANIES = new Set<string>(parseYaml(featuredCompaniesRaw));

/** The featured entries, best first, picked from their scores and `featured` flags (see featured.ts). */
export function featuredEntries(all: Entry[], now = Date.now()): { lead: Entry; cards: Entry[] } {
  const byId = new Map(all.map((e) => [e.id, e]));
  const candidates = all.map((e) => ({
    id: e.id,
    company: e.data.company,
    kind: e.data.kind,
    domains: e.data.domains,
    publishedAt: e.data.publishedAt,
    difficulty: e.data.difficulty,
    severity: e.data.incident?.severity,
    featured: e.data.featured,
  }));
  const hn = hnData as HnFile;
  const pinned = all.find((e) => e.data.pinned);
  const lead =
    candidates.find((c) => c.id === pinned?.id) ??
    pickLead(candidates, hn, now, undefined, FEATURED_COMPANIES) ??
    candidates[0];
  const picks = pickFeatured(candidates, hn, now, undefined, FEATURED_COMPANIES, lead);
  return { lead: byId.get(lead.id)!, cards: picks.filter((c) => c !== lead).map((c) => byId.get(c.id)!) };
}

export const isIncident = (e: Entry) => INCIDENT_KINDS.includes(e.data.kind);

export const companySlug = (company: string) => slugify(company);
export const entryHref = (e: Entry) => `/entries/${e.id}/`;
export const companyHref = (company: string) => `/companies/${companySlug(company)}/`;
export const domainHref = (domain: Domain) => `/domains/${domain}/`;

export function formatDate(d: Date, style: 'month' | 'day' = 'month') {
  return d.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    ...(style === 'day' ? { day: 'numeric' } : {}),
  });
}

export function readLinks(e: Entry) {
  const broken = e.data.linkStatus === 'broken' && !!e.data.archiveUrl;
  return {
    primary: broken ? e.data.archiveUrl! : e.data.url,
    primaryIsArchive: broken,
    archive: e.data.archiveUrl,
    archivedOn: e.data.archiveUrl ? archiveDate(e.data.archiveUrl) : undefined,
  };
}

function archiveDate(url: string): Date | undefined {
  const m = url.match(/\/web\/(\d{4})(\d{2})(\d{2})/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : undefined;
}

export function relatedEntries(entry: Entry, all: Entry[], limit = 6): Entry[] {
  const score = (o: Entry) =>
    (o.data.company === entry.data.company ? 3 : 0) +
    o.data.domains.filter((d) => entry.data.domains.includes(d)).length * 2 +
    o.data.tags.filter((t) => entry.data.tags.includes(t)).length * 2 +
    (o.data.kind === entry.data.kind ? 1 : 0);
  const ranked = all
    .filter((o) => o.id !== entry.id)
    .map((o) => ({ o, s: score(o) }))
    .filter(({ s }) => s > 1)
    .sort((a, b) => b.s - a.s || b.o.data.publishedAt.valueOf() - a.o.data.publishedAt.valueOf());
  const perCompany = new Map<string, number>();
  const out: Entry[] = [];
  for (const { o } of ranked) {
    const n = perCompany.get(o.data.company) ?? 0;
    if (n >= 2) continue;
    perCompany.set(o.data.company, n + 1);
    out.push(o);
    if (out.length === limit) break;
  }
  return out;
}

export function companies(all: Entry[]) {
  const map = new Map<string, number>();
  for (const e of all) map.set(e.data.company, (map.get(e.data.company) ?? 0) + 1);
  return [...map]
    .map(([name, count]) => ({ name, slug: companySlug(name), count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
