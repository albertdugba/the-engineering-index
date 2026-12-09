import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { parse as parseYaml } from 'yaml';
import { classify } from './classify.ts';
import { feedFileSchema, sourcesSchema, type FeedFile, type FeedItem, type Source } from '../src/lib/feed-schema.ts';

const SOURCES_PATH = new URL('../src/data/sources.yaml', import.meta.url);
const FEED_PATH = new URL('../src/data/feed.json', import.meta.url);
const PER_SOURCE = 50;
const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;
const EXCERPT_CHARS = 240;
const UA = 'Mozilla/5.0 (compatible; engineering-index-feeds/1.0)';
const IMAGE_LOOKUPS = process.argv.includes('--images=all') ? Infinity : 400;
// `--only=id,id` fetches just those blogs and leaves every other blog's posts as they were,
// e.g. to add new sources or retry ones that were rate-limited.
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',').filter(Boolean);

const asArray = <T>(x: T | T[] | undefined | null): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

function text(node: unknown): string {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === 'object') {
    const o = node as Record<string, unknown>;
    return text(o['#text'] ?? o['__cdata'] ?? '');
  }
  return '';
}

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©', reg: '®', trade: '™', middot: '·',
};
function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function plainText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|figure|figcaption|pre)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const BYLINE = /\||\bAuthors?\s*:|\bBy\s*:/;

function excerpt(s: string, title: string): string {
  let clean = s
    .replace(/Continue reading on .*$/i, '')
    .replace(/The post .* appeared first on .*$/i, '')
    .replace(/\[(…|\.\.\.)\]|Read More\.*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.toLowerCase().startsWith(title.toLowerCase())) clean = clean.slice(title.length).trim();
  if (BYLINE.test(clean.slice(0, 160))) {
    const sentences = clean.split(/(?<=[.!?])\s+/);
    const start = sentences.findIndex((x) => x.length >= 40 && !BYLINE.test(x));
    clean = start >= 0 ? sentences.slice(start).join(' ') : '';
  }
  clean = clean.replace(/\s+By\s*:\s.*$/, '').trim();
  if (clean.length <= EXCERPT_CHARS) return clean;
  const cut = clean.slice(0, EXCERPT_CHARS);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:\s]+$/, '')}…`;
}

function cleanUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (!/^https?:$/.test(u.protocol)) return null;
    for (const key of [...u.searchParams.keys()]) {
      if (/^utm_|^source$|^sk$/.test(key)) u.searchParams.delete(key);
    }
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

const idFor = (url: string) => createHash('sha1').update(url).digest('hex').slice(0, 12);

interface RawPost {
  title: string;
  url: string;
  date: Date;
  summary: string;
  image?: string;
}

const NOT_A_PREVIEW = /\/_\/stat\?|feedburner|pixel|gravatar|\.gif(\?|$)|emoji|\/avatar|1x1|spacer/i;

function feedImage(it: Record<string, any>, html: string): string | undefined {
  const candidates: string[] = [];
  for (const m of [...asArray(it['media:content']), ...asArray(it['media:group']?.['media:content'])]) {
    if (!m['@_medium'] || m['@_medium'] === 'image' || /^image\//.test(m['@_type'] ?? '')) candidates.push(m['@_url']);
  }
  for (const t of asArray(it['media:thumbnail'])) candidates.push(t['@_url']);
  for (const e of asArray(it.enclosure)) if (/^image\//.test(e['@_type'] ?? '')) candidates.push(e['@_url']);
  if (it['itunes:image']?.['@_href']) candidates.push(it['itunes:image']['@_href']);
  for (const m of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) candidates.push(decodeEntities(m[1]));
  return candidates.find((c) => typeof c === 'string' && /^https?:\/\//.test(c) && !NOT_A_PREVIEW.test(c));
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  cdataPropName: '__cdata',
  processEntities: true,
  htmlEntities: true,
});

function atomLink(links: unknown): string {
  const list = asArray(links as Record<string, string> | Record<string, string>[]);
  const pick = list.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? list[0];
  return pick?.['@_href'] ?? text(pick);
}

function parseFeed(xml: string): RawPost[] {
  const doc = parser.parse(xml) as Record<string, any>;
  const rssItems = asArray(doc.rss?.channel?.item ?? doc['rdf:RDF']?.item);
  const atomEntries = asArray(doc.feed?.entry);

  const posts: RawPost[] = [];
  for (const it of rssItems) {
    const link = text(it.link) || (it.guid?.['@_isPermaLink'] !== 'false' ? text(it.guid) : '');
    const html = text(it.description) || text(it['content:encoded']);
    posts.push({
      title: plainText(text(it.title)),
      url: link,
      date: new Date(text(it.pubDate) || text(it['dc:date'])),
      summary: plainText(html),
      image: feedImage(it, `${text(it['content:encoded'])} ${text(it.description)}`),
    });
  }
  for (const e of atomEntries) {
    posts.push({
      title: plainText(text(e.title)),
      url: atomLink(e.link),
      date: new Date(text(e.published) || text(e.updated)),
      summary: plainText(text(e.summary) || text(e.content)),
      image: feedImage(e, `${text(e.content)} ${text(e.summary)}`),
    });
  }
  return posts;
}

interface SourceResult {
  source: Source;
  items?: FeedItem[];
  error?: string;
  /** Not fetched this run (see --only): keep what the last run had. */
  skipped?: boolean;
}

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
        headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' },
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
  hostQueues.set(host, result.then(() => sleep(gap), () => sleep(gap)));
  return result;
}

async function fetchSource(source: Source): Promise<SourceResult> {
  if (isMedium(source.feedUrl) && Date.now() - startedAt > MEDIUM_BUDGET_MS) {
    return { source, error: 'not fetched: Medium time budget used up' };
  }
  try {
    const res = await politeFetch(source.feedUrl);
    if (!res.ok) return { source, error: `HTTP ${res.status}` };
    const posts = parseFeed(await res.text());
    if (posts.length === 0) return { source, error: 'no posts found in feed' };

    const items: FeedItem[] = [];
    for (const p of posts) {
      const url = cleanUrl(p.url);
      if (!url || !p.title || Number.isNaN(p.date.valueOf())) continue;
      if (p.date.valueOf() > Date.now() + 86_400_000) continue;
      const ex = excerpt(p.summary, p.title);
      const c = classify(p.title, ex, source.defaultDomains);
      if (source.requireMatch && !c.engineering) continue;
      items.push({
        id: idFor(url),
        sourceId: source.id,
        company: source.company,
        title: p.title,
        url,
        publishedAt: p.date.toISOString(),
        excerpt: ex,
        kind: c.kind,
        domains: c.domains,
        ...(p.image ? { image: cleanUrl(p.image) ?? undefined } : {}),
      });
    }
    items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    return { source, items: items.slice(0, PER_SOURCE) };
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
    for (const tag of html.match(/<meta[^>]+>/gi) ?? []) {
      if (!/(property|name)=["'](og:image|og:image:url|twitter:image)["']/i.test(tag)) continue;
      const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
      if (!content) continue;
      const abs = cleanUrl(new URL(decodeEntities(content), res.url || url).toString());
      if (abs && !NOT_A_PREVIEW.test(abs)) return abs;
    }
    return null;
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

  const bySource = new Map<string, Map<string, number>>();
  for (const i of items) {
    if (!i.image) continue;
    const counts = bySource.get(i.sourceId) ?? new Map<string, number>();
    counts.set(i.image, (counts.get(i.image) ?? 0) + 1);
    bySource.set(i.sourceId, counts);
  }
  for (const i of items) if (i.image && (bySource.get(i.sourceId)?.get(i.image) ?? 0) >= 3) i.image = null;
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
  const lastOk = (s: Source) => previous?.sources.find((h) => h.id === s.id)?.lastSuccess ?? '';
  const mediumSources = wanted.filter((s) => isMedium(s.feedUrl)).sort((a, b) => lastOk(a).localeCompare(lastOk(b)));
  const otherSources = wanted.filter((s) => !isMedium(s.feedUrl));
  const [mediumResults, otherResults] = await Promise.all([
    pool(mediumSources, 1, fetchSource),
    pool(otherSources, CONCURRENCY, fetchSource),
  ]);
  const fetched = [...mediumResults, ...otherResults];
  const byId = new Map(fetched.map((r) => [r.source.id, r]));
  const results: SourceResult[] = sources.map((source) => byId.get(source.id) ?? { source, skipped: true });

  const items: FeedItem[] = [];
  const health: FeedFile['sources'] = [];
  for (const r of results) {
    const prevHealth = previous?.sources.find((s) => s.id === r.source.id);
    const earlier = previous?.items.filter((i) => i.sourceId === r.source.id) ?? [];
    if (r.skipped) {
      items.push(...earlier);
      if (prevHealth) health.push(prevHealth);
      continue;
    }
    const earlierImage = new Map(earlier.map((i) => [i.id, i.image]));
    const fresh = (r.items ?? []).map((i) => (i.image || !earlierImage.has(i.id) ? i : { ...i, image: earlierImage.get(i.id) }));
    const ids = new Set(fresh.map((i) => i.id));
    const kept = [...fresh, ...earlier.filter((i) => !ids.has(i.id))];
    items.push(...kept);
    health.push({
      id: r.source.id,
      company: r.source.company,
      blogUrl: r.source.blogUrl,
      ok: !r.error,
      itemCount: kept.length,
      lastSuccess: r.error ? (prevHealth?.lastSuccess ?? null) : now,
      ...(r.error ? { error: r.error } : {}),
    });
  }

  const seen = new Set<string>();
  const finalItems = items
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
  await fillImages(finalItems);

  const next = feedFileSchema.parse({ generatedAt: now, sources: health, items: finalItems });

  const pad = (s: string, n: number) => s.padEnd(n);
  for (const s of health) {
    console.log(`${s.ok ? '✓' : '✗'} ${pad(s.company, 16)} ${String(s.itemCount).padStart(3)} posts${s.error ? `  (${s.error}${s.itemCount ? ', kept earlier posts' : ''})` : ''}`);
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
