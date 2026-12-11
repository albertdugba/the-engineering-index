// A report on the followed blogs, from the last refresh's src/data/feed.json: blogs that keep failing,
// and blogs that have gone quiet (often a sign the blog moved and the feed was left behind).
// Prints Markdown; .github/workflows/feed-health.yml posts it to a GitHub issue each week.
// Exits 0 either way: an empty report means nothing needs attention.
import { readFile } from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import { feedFileSchema, sourcesSchema } from '../src/lib/feed-schema.ts';
import { healthReport } from './feed-health-report.ts';

const feed = feedFileSchema.parse(
  JSON.parse(await readFile(new URL('../src/data/feed.json', import.meta.url), 'utf8')),
);
const sources = sourcesSchema.parse(
  parseYaml(await readFile(new URL('../src/data/sources.yaml', import.meta.url), 'utf8')),
);
console.log(healthReport(sources, feed, Date.now()));
