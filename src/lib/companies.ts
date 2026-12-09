import { parse } from 'yaml';
import colors from '../data/company-colors.json';
import companiesRaw from '../data/companies.yaml?raw';
import sourcesRaw from '../data/sources.yaml?raw';
import { companySlug, type Entry } from './entries';
import { feedItems, type FeedItem } from './feed';
import { slugify } from './taxonomy';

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
