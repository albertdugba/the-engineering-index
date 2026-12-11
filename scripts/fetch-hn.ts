// Looks up how each library entry did on Hacker News (points and comments) and writes
// src/data/hn.json, which the home page uses to pick featured entries (see src/lib/featured.ts).
// Uses HN's public search API (hn.algolia.com): no key needed. Run weekly by .github/workflows/hn.yml.
import { readFile, writeFile } from 'node:fs/promises';
import { getField, readEntryFiles, sleep } from './frontmatter.ts';
import { sameUrl, type HnFile } from '../src/lib/featured.ts';

const HN_PATH = new URL('../src/data/hn.json', import.meta.url);
const UA = 'engineering-index-hn/1.0';

interface Hit {
  url?: string;
  points?: number;
  num_comments?: number;
}

async function lookup(url: string): Promise<{ points: number; comments: number }> {
  // Searching for the address without its scheme finds submissions of it; keep only exact matches,
  // and the best-scoring one if it was posted more than once.
  const query = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const api = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&restrictSearchableAttributes=url&hitsPerPage=20`;
  const res = await fetch(api, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HN search ${res.status}`);
  const hits = ((await res.json()) as { hits: Hit[] }).hits.filter((h) => h.url && sameUrl(h.url, url));
  const best = hits.sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
  return { points: best?.points ?? 0, comments: best?.num_comments ?? 0 };
}

async function main() {
  let previous: HnFile = {};
  try {
    previous = JSON.parse(await readFile(HN_PATH, 'utf8'));
  } catch {
    // First run.
  }
  const next: HnFile = {};
  let failed = 0;
  for (const { file, frontmatter } of await readEntryFiles()) {
    const id = file.replace(/\.mdx?$/, '');
    const url = getField(frontmatter, 'url');
    if (!url) continue;
    try {
      next[id] = await lookup(url);
      console.log(`${String(next[id].points).padStart(5)} pts  ${id}`);
    } catch (err) {
      // Keep last week's numbers rather than dropping an entry's score for one failed request.
      failed++;
      if (previous[id]) next[id] = previous[id];
      console.log(`    ✗      ${id} (${(err as Error).message})`);
    }
    await sleep(300);
  }
  const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(HN_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
  const found = Object.values(next).filter((v) => v.points > 0).length;
  console.log(
    `\n${found}/${Object.keys(next).length} entries found on Hacker News${failed ? `, ${failed} lookups failed` : ''}`,
  );
}

await main();
