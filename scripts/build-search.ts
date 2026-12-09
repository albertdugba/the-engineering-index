import { readFile } from 'node:fs/promises';
import * as pagefind from 'pagefind';
import { DOMAINS, KINDS } from '../src/lib/taxonomy.ts';
import type { FeedFile } from '../src/lib/feed-schema.ts';
import { searchKeywords } from '../src/lib/search-keywords.ts';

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
    // Topic and type names, plus other names for what the post mentions (k8s → Kubernetes...),
    // so it turns up for more searches. Results show the summary, never this text.
    content: [
      item.title,
      item.company,
      item.excerpt,
      item.domains.map((d) => DOMAINS[d].label).join(', '),
      item.kind ? kind : '',
      searchKeywords(`${item.title} ${item.excerpt ?? ''}`).join(', '),
    ]
      .filter(Boolean)
      .join('. '),
    language: 'en',
    meta: {
      title: item.title,
      company: item.company,
      kind,
      date: item.publishedAt.slice(0, 10),
      external: 'true',
      ...(item.excerpt ? { summary: item.excerpt } : {}),
      ...(item.image ? { image: item.image } : {}),
    },
    filters: {
      type: ['Blog post'],
      company: [item.company],
      topic: item.domains.map((d) => DOMAINS[d].label),
      ...(item.kind ? { kind: [kind] } : {}),
    },
    sort: { date: item.publishedAt },
  });
  if (res.errors.length) fail(`adding ${item.url}`, res.errors);
}

const written = await index.writeFiles({ outputPath });
if (written.errors.length) fail('writing files', written.errors);
await pagefind.close();
console.log(
  `Search index: write-up pages from ${pages.page_count} scanned + ${feed.items.length} blog posts → ${outputPath}`,
);
