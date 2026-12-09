// Re-tags every post in feed.json with the current rules in classify.ts. Posts keep the topics they were
// given when first fetched, so run this after changing a rule or adding a topic: npm run retag
import { readFile, writeFile } from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import { feedFileSchema, sourcesSchema } from '../src/lib/feed-schema.ts';
import { classify } from './classify.ts';

const SOURCES_PATH = new URL('../src/data/sources.yaml', import.meta.url);
const FEED_PATH = new URL('../src/data/feed.json', import.meta.url);

const sources = sourcesSchema.parse(parseYaml(await readFile(SOURCES_PATH, 'utf8')));
const feed = feedFileSchema.parse(JSON.parse(await readFile(FEED_PATH, 'utf8')));
const defaults = new Map(sources.map((s) => [s.id, s.defaultDomains]));

let changed = 0;

const items = feed.items.map((item) => {
  const { domains } = classify(item.title, item.excerpt, defaults.get(item.sourceId) ?? []);

  if (domains.join() === item.domains.join()) return item;

  changed++;
  return { ...item, domains };
});

await writeFile(FEED_PATH, `${JSON.stringify({ ...feed, items }, null, 2)}\n`);

console.log(`Re-tagged ${changed} of ${items.length} posts.`);
