import { readFile } from 'node:fs/promises';
import * as pagefind from 'pagefind';
import { DOMAINS, KINDS } from '../src/lib/taxonomy.ts';
import type { FeedFile } from '../src/lib/feed-schema.ts';

const outputPath = process.argv[2] ?? 'dist/pagefind';

function fail(step: string, errors: string[]): never {
  console.error(`Search index: ${step} failed\n${errors.join('\n')}`);
  process.exit(1);
}

const { index, errors } = await pagefind.createIndex({});
if (!index) fail('creating the index', errors);

const pages = await index.addDirectory({ path: 'dist' });
if (pages.errors.length) fail('reading dist/', pages.errors);

const feed = JSON.parse(await readFile('src/data/feed.json', 'utf8')) as FeedFile;
for (const item of feed.items) {
  const kind = item.kind ? KINDS[item.kind].label : 'Article';
  const res = await index.addCustomRecord({
    url: item.url,
    content: [item.title, item.company, item.excerpt].filter(Boolean).join('. '),
    language: 'en',
    meta: {
      title: item.title,
      company: item.company,
      kind,
      date: item.publishedAt.slice(0, 10),
      external: 'true',
      ...(item.image ? { image: item.image } : {}),
    },
    filters: { type: ['Blog post'], company: [item.company], topic: item.domains.map((d) => DOMAINS[d].label) },
    sort: { date: item.publishedAt },
  });
  if (res.errors.length) fail(`adding ${item.url}`, res.errors);
}

const written = await index.writeFiles({ outputPath });
if (written.errors.length) fail('writing files', written.errors);
await pagefind.close();
console.log(`Search index: write-up pages from ${pages.page_count} scanned + ${feed.items.length} blog posts → ${outputPath}`);
