import { parse } from 'yaml';
import colors from '../data/company-colors.json';
import companiesRaw from '../data/companies.yaml?raw';
import sourcesRaw from '../data/sources.yaml?raw';
import { companySlug, type Entry } from './entries';
import { feedItems, type FeedItem } from './feed';
import { slugify, type Domain } from './taxonomy';

export interface Company {
  name: string;
  slug: string;
  entries: number;
  posts: number;
}

export function allCompanies(all: Entry[]): Company[] {
  const map = new Map<string, Company>();
  const get = (name: string) => {
    const slug = companySlug(name);
    let c = map.get(slug);
    if (!c) {
      c = { name, slug, entries: 0, posts: 0 };
      map.set(slug, c);
    }
    return c;
  };
  for (const e of all) get(e.data.company).entries++;
  for (const i of feedItems) get(i.company).posts++;
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

export interface CompanyProfile {
  latest?: { title: string; date: Date };
  topics: Domain[];
}

/** Each company's newest post or write-up and the topics it writes about most, keyed by slug. */
export function companyProfiles(all: Entry[], topicLimit = 3): Map<string, CompanyProfile> {
  const work = new Map<string, { latest?: CompanyProfile['latest']; counts: Map<Domain, number> }>();

  const add = (company: string, title: string, date: Date, domains: readonly Domain[]) => {
    const slug = companySlug(company);
    const entry = work.get(slug) ?? { counts: new Map<Domain, number>() };

    if (!entry.latest || date > entry.latest.date) entry.latest = { title, date };
    for (const d of domains) entry.counts.set(d, (entry.counts.get(d) ?? 0) + 1);

    work.set(slug, entry);
  };

  for (const e of all) add(e.data.company, e.data.title, e.data.publishedAt, e.data.domains);
  for (const i of feedItems) add(i.company, i.title, new Date(i.publishedAt), i.domains);

  const profiles = new Map<string, CompanyProfile>();

  for (const [slug, { latest, counts }] of work) {
    const topics = [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, topicLimit)
      .map(([d]) => d);

    profiles.set(slug, { latest, topics });
  }

  return profiles;
}

export const feedPostsFor = (slug: string): FeedItem[] => feedItems.filter((i) => companySlug(i.company) === slug);

export const NEUTRAL_BAND = '#26261f';

export const companyColor = (company: string): string =>
  (colors as Record<string, string>)[slugify(company)] ?? NEUTRAL_BAND;

const sites = parse(companiesRaw) as Record<string, string>;
const sources = parse(sourcesRaw) as { company: string; blogUrl: string }[];

export function companyLinks(name: string) {
  const slug = slugify(name);
  const domain = Object.entries(sites).find(([c]) => slugify(c) === slug)?.[1];
  const blog = sources.find((s) => slugify(s.company) === slug)?.blogUrl;
  return { website: domain ? `https://${domain.replace(/^https?:\/\//, '')}` : undefined, blog };
}
