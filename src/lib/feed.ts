import raw from '../data/feed.json';
import { feedFileSchema, type FeedItem } from './feed-schema';
import { slugify } from './taxonomy';

const feed = feedFileSchema.parse(raw);

export type { FeedItem };
export const feedItems: FeedItem[] = feed.items;
export const feedSources = feed.sources;
export const feedGeneratedAt = new Date(feed.generatedAt);

export function feedCompanies() {
  const map = new Map<string, number>();
  for (const i of feedItems) map.set(i.company, (map.get(i.company) ?? 0) + 1);
  return [...map]
    .map(([name, count]) => ({ name, slug: slugify(name), count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const FEED_PAGE_SIZE = 50;

export function feedFiltered(domain?: string, kind?: string) {
  return feedItems.filter((i) => (!domain || i.domains.includes(domain as never)) && (!kind || i.kind === kind));
}

export function feedHref(domain?: string, kind?: string, page = 1) {
  return `/feed/${[domain, kind, page > 1 ? String(page) : undefined]
    .filter(Boolean)
    .map((p) => `${p}/`)
    .join('')}`;
}

export function relatedFeedPosts(
  entry: { company: string; url: string; tags: string[]; domains: string[]; kind: string },
  limit = 6,
): FeedItem[] {
  const patterns = entry.tags.map((t) => {
    const re = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[-_]+/g, '[-\\s]?')}\\b`, 'i');
    const share = feedItems.filter((i) => re.test(i.title) || re.test(i.excerpt)).length / feedItems.length;
    return { re, weight: share > 0.03 ? 1 : 3 };
  });
  const scored = feedItems
    .filter((i) => i.url !== entry.url)
    .map((i) => {
      const same = i.company === entry.company;
      const sharedDomains = i.domains.filter((d) => entry.domains.includes(d)).length;
      let topic = 0;
      for (const p of patterns) {
        if (p.re.test(i.title)) topic += p.weight + 1;
        else if (p.re.test(i.excerpt)) topic += p.weight;
      }
      const score = (same ? 3 : 0) + topic + sharedDomains + (i.kind === entry.kind ? 1 : 0);
      return { i, score, counts: topic >= 3 || (same && (topic > 0 || sharedDomains >= 2)) };
    })
    .filter((x) => x.counts && x.score >= 4)
    .sort((a, b) => b.score - a.score || b.i.publishedAt.localeCompare(a.i.publishedAt));

  const perCompany = new Map<string, number>();
  const out: FeedItem[] = [];
  for (const { i } of scored) {
    const n = perCompany.get(i.company) ?? 0;
    if (n >= 2) continue;
    perCompany.set(i.company, n + 1);
    out.push(i);
    if (out.length === limit) break;
  }
  return out;
}
