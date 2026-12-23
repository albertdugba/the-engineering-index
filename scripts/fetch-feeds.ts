import { readFile, writeFile } from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import {
  cleanUrl,
  dropSharedImages,
  failedFirst,
  mergeFeed,
  metaImage,
  pageDate,
  pageLinks,
  pagePost,
  parseFeed,
  toItems,
  type RawPost,
  type SourceResult,
} from './feed-parse.ts';
import { feedFileSchema, sourcesSchema, type FeedFile, type FeedItem, type Source } from '../src/lib/feed-schema.ts';

const SOURCES_PATH = new URL('../src/data/sources.yaml', import.meta.url);
const FEED_PATH = new URL('../src/data/feed.json', import.meta.url);
const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;
const UA = 'Mozilla/5.0 (compatible; engineering-index-feeds/1.0)';
const IMAGE_LOOKUPS = process.argv.includes('--images=all') ? Infinity : 400;
// `--only=id,id` fetches just those blogs and leaves every other blog's posts as they were,
// e.g. to add new sources or retry ones that were rate-limited.
const ONLY = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice('--only='.length)
  .split(',')
  .filter(Boolean);

// A page source opens each new post's page; this caps how many per run (the rest come next run).
const NEW_PAGE_POSTS = 15;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const hostQueues = new Map<string, Promise<unknown>>();
const HOST_GAP_MS = 1500;

// About 70 blogs live on medium.com, which rate-limits hard (especially from GitHub's runners).
// They get their own one-at-a-time lane with a longer gap and longer back-off, and a time budget:
// whatever is left when it runs out keeps its earlier posts and goes first next time.
const MEDIUM_HOST = 'medium.com';
const MEDIUM_GAP_MS = 4000;
const MEDIUM_BUDGET_MS = 15 * 60_000;
const startedAt = Date.now();
const isMedium = (url: string) => new URL(url).host === MEDIUM_HOST;

function politeFetch(url: string): Promise<Response> {
  const host = new URL(url).host;
  const medium = host === MEDIUM_HOST;
  const gap = medium ? MEDIUM_GAP_MS : HOST_GAP_MS;
  const run = async () => {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: 'follow',
      });
      if (res.status !== 429 || attempt >= 2) return res;
      await res.body?.cancel();
      // Medium: 20s, then 40s. Everyone else: 5s, then 10s. Retry-After wins when it's sent.
      const base = medium ? 20_000 : 5000;
      const wait = Number(res.headers.get('retry-after')) * 1000 || base * 2 ** attempt;
      await sleep(Math.min(wait, medium ? 60_000 : 30_000));
    }
  };
  const previous = hostQueues.get(host) ?? Promise.resolve();
  const result = previous.then(run, run);
  hostQueues.set(
    host,
    result.then(
      () => sleep(gap),
      () => sleep(gap),
    ),
  );
  return result;
}

async function fetchPageSource(source: Source, known: Set<string>): Promise<SourceResult> {
  const res = await politeFetch(source.feedUrl);
  if (!res.ok) return { source, error: `HTTP ${res.status}` };
  // Links are resolved against the configured address, not where it redirected to, so a site that
  // redirects to another host (github.blog to blog.github.com) keeps its usual post addresses.
  const links = pageLinks(await res.text(), source.feedUrl, source.linkPattern!, source.exclude);
  if (links.length === 0) return { source, error: 'no post links found on the page' };
  // Posts already in the feed keep what was read before; only new ones are opened.
  const posts: RawPost[] = [];
  for (const url of links.filter((u) => !known.has(u)).slice(0, NEW_PAGE_POSTS)) {
    try {
      const page = await politeFetch(url);
      const post = page.ok ? pagePost(await page.text(), url) : null;
      if (post) posts.push(post);
      else
        console.log(`  ${source.id}: skipped ${url} (${page.ok ? 'no title or date found' : `HTTP ${page.status}`})`);
    } catch (err) {
      console.log(`  ${source.id}: skipped ${url} (${(err as Error).message})`);
    }
  }
  return { source, items: toItems(source, posts) };
}

/** Replaces the feed's date of each new post with the one on its page; a post whose page has none is left out. */
async function datesFromPages(posts: RawPost[], known: Set<string>) {
  const isNew = (p: RawPost) => !known.has(cleanUrl(p.url) ?? p.url);
  const fresh = posts.filter(isNew).slice(0, NEW_PAGE_POSTS);
  const unread = new Set(posts.filter((p) => isNew(p) && !fresh.includes(p)));
  for (const post of fresh) {
    try {
      const page = await politeFetch(post.url);
      const date = page.ok ? pageDate(await page.text()) : null;
      if (date) post.date = date;
      else unread.add(post);
    } catch {
      unread.add(post);
    }
  }
  // Better left for the next run than shown with a date that may be wrong.
  for (const p of unread) posts.splice(posts.indexOf(p), 1);
}

async function fetchSource(source: Source, known: Set<string> = new Set()): Promise<SourceResult> {
  if (isMedium(source.feedUrl) && Date.now() - startedAt > MEDIUM_BUDGET_MS) {
    return { source, error: 'not fetched: Medium time budget used up' };
  }
  try {
    if (source.format === 'page') return await fetchPageSource(source, known);
    const res = await politeFetch(source.feedUrl);
    if (!res.ok) return { source, error: `HTTP ${res.status}` };
    const posts = parseFeed(await res.text());
    if (posts.length === 0) return { source, error: 'no posts found in feed' };
    if (source.pageDates) await datesFromPages(posts, known);

    return { source, items: toItems(source, posts) };
  } catch (err) {
    const e = err as Error;
    return { source, error: e.name === 'TimeoutError' ? `timed out after ${TIMEOUT_MS / 1000}s` : e.message };
  }
}

async function pool<T, R>(inputs: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(inputs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, inputs.length) }, async () => {
      while (next < inputs.length) {
        const i = next++;
        out[i] = await fn(inputs[i]);
      }
    }),
  );
  return out;
}

async function pageImage(url: string): Promise<string | null> {
  try {
    const res = await politeFetch(url);
    if (!res.ok || !res.headers.get('content-type')?.includes('html')) {
      await res.body?.cancel();
      return null;
    }
    const reader = res.body!.getReader();
    let html = '';
    while (html.length < 300_000 && !/<\/head>/i.test(html)) {
      const { done, value } = await reader.read();
      if (done) break;
      html += new TextDecoder().decode(value);
    }
    await reader.cancel();
    return metaImage(html, res.url || url);
  } catch {
    return null;
  }
}

async function fillImages(items: FeedItem[]) {
  const todo = items.filter((i) => i.image === undefined).slice(0, IMAGE_LOOKUPS);
  if (todo.length) console.log(`Looking up preview images for ${todo.length} posts…`);
  await pool(todo, 24, async (item) => {
    item.image = await pageImage(item.url);
  });

  dropSharedImages(items);
}

async function loadPrevious(): Promise<FeedFile | null> {
  try {
    return feedFileSchema.parse(JSON.parse(await readFile(FEED_PATH, 'utf8')));
  } catch {
    return null;
  }
}

async function main() {
  const sources = sourcesSchema.parse(parseYaml(await readFile(SOURCES_PATH, 'utf8')));
  const previous = await loadPrevious();
  const now = new Date().toISOString();

  const unknown = ONLY?.filter((id) => !sources.some((s) => s.id === id)) ?? [];
  if (unknown.length) throw new Error(`--only: no source with id ${unknown.join(', ')}`);
  const wanted = ONLY ? sources.filter((s) => ONLY.includes(s.id)) : sources;
  // Medium blogs that failed last time (or never loaded) go first, so the same ones don't miss out every day.
  const mediumSources = failedFirst(
    wanted.filter((s) => isMedium(s.feedUrl)),
    previous,
  );
  const otherSources = wanted.filter((s) => !isMedium(s.feedUrl));
  const [mediumResults, otherResults] = await Promise.all([
    pool(mediumSources, 1, fetchSource),
    pool(otherSources, CONCURRENCY, (s) =>
      fetchSource(s, new Set(previous?.items.filter((i) => i.sourceId === s.id).map((i) => i.url))),
    ),
  ]);
  const fetched = [...mediumResults, ...otherResults];
  const { items: finalItems, health } = mergeFeed(sources, fetched, previous, now);
  await fillImages(finalItems);

  const next = feedFileSchema.parse({ generatedAt: now, sources: health, items: finalItems });

  const pad = (s: string, n: number) => s.padEnd(n);
  for (const s of health) {
    console.log(
      `${s.ok ? '✓' : '✗'} ${pad(s.company, 16)} ${String(s.itemCount).padStart(3)} posts${s.error ? `  (${s.error}${s.itemCount ? ', kept earlier posts' : ''})` : ''}`,
    );
  }
  const failed = health.filter((s) => !s.ok).length;
  console.log(`\n${finalItems.length} posts from ${health.length - failed}/${health.length} blogs`);

  const strip = (f: FeedFile | null) =>
    f && JSON.stringify({ items: f.items, sources: f.sources.map(({ lastSuccess: _, ...s }) => s) });
  if (strip(previous) === strip(next)) {
    console.log('No changes; feed.json left as is.');
    return;
  }
  await writeFile(FEED_PATH, `${JSON.stringify(next, null, 2)}\n`);
  console.log('Wrote src/data/feed.json');
}

await main();
