// The aggregated feed, validated at build time: a malformed feed.json fails the build.
import raw from '../data/feed.json';
import { feedFileSchema, type FeedItem } from './feed-schema';
import { slugify } from './taxonomy';

const feed = feedFileSchema.parse(raw);

export type { FeedItem };
export const feedItems: FeedItem[] = feed.items;
export const feedSources = feed.sources;
export const feedGeneratedAt = new Date(feed.generatedAt);

/** Companies in the feed with post counts, for the filter bar. */
export function feedCompanies() {
  const map = new Map<string, number>();
  for (const i of feedItems) map.set(i.company, (map.get(i.company) ?? 0) + 1);
  return [...map]
    .map(([name, count]) => ({ name, slug: slugify(name), count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
