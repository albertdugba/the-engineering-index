/**
 * Gathers recent posts from the blogs in src/data/sources.yaml into src/data/feed.json.
 *
 *   npm run feeds
 *
 * - RSS 2.0 and Atom, fetched 6 at a time with a timeout.
 * - Keeps at most PER_SOURCE recent posts per blog, from the last MAX_AGE_DAYS.
 * - Stores only a short excerpt of each post, never the article itself.
 * - Auto-tags each post with scripts/classify.ts.
 * - If a blog fails, its posts from the last successful run are kept.
 * - Writes the file only when the posts or source health actually changed.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { parse as parseYaml } from 'yaml';
import { classify } from './classify.ts';
import { feedFileSchema, sourcesSchema, type FeedFile, type FeedItem, type Source } from '../src/lib/feed-schema.ts';

const SOURCES_PATH = new URL('../src/data/sources.yaml', import.meta.url);
const FEED_PATH = new URL('../src/data/feed.json', import.meta.url);
const PER_SOURCE = 15;
const MAX_AGE_DAYS = 365;
const MAX_ITEMS = 500;
const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;
const EXCERPT_CHARS = 240;
const UA = 'Mozilla/5.0 (compatible; eng-postmortems-feeds/1.0)';

// ---------- small helpers ----------

const asArray = <T>(x: T | T[] | undefined | null): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

/** Text content of a parsed XML node, whatever shape the parser gave us. */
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

// Bylines ("Jane Doe | Staff Engineer", "Authors: …", "By: …") that Medium-style feeds put first.
const BYLINE = /\||\bAuthors?\s*:|\bBy\s*:/;

function excerpt(s: string, title: string): string {
  let clean = s
    .replace(/Continue reading on .*$/i, '') // Medium
    .replace(/The post .* appeared first on .*$/i, '') // WordPress
    .replace(/\[(…|\.\.\.)\]|Read More\.*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Some feeds repeat the title at the start of the content.
  if (clean.toLowerCase().startsWith(title.toLowerCase())) clean = clean.slice(title.length).trim();
  // Skip leading sentences that are bylines, then drop a byline that follows the first sentence.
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

/** Drop tracking parameters so the same post from two runs dedupes. */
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

// ---------- parsing ----------

interface RawPost {
  title: string;
  url: string;
  date: Date;
  summary: string;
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
    posts.push({
      title: plainText(text(it.title)),
      url: link,
      date: new Date(text(it.pubDate) || text(it['dc:date'])),
      summary: plainText(text(it.description) || text(it['content:encoded'])),
    });
  }
  for (const e of atomEntries) {
    posts.push({
      title: plainText(text(e.title)),
      url: atomLink(e.link),
      date: new Date(text(e.published) || text(e.updated)),
      summary: plainText(text(e.summary) || text(e.content)),
    });
  }
  return posts;
}

// ---------- fetching ----------

interface SourceResult {
  source: Source;
  items?: FeedItem[];
  error?: string;
}

async function fetchSource(source: Source): Promise<SourceResult> {
  try {
    const res = await fetch(source.feedUrl, {
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'follow',
    });
    if (!res.ok) return { source, error: `HTTP ${res.status}` };
    const posts = parseFeed(await res.text());
    if (posts.length === 0) return { source, error: 'no posts found in feed' };

    const cutoff = Date.now() - MAX_AGE_DAYS * 86_400_000;
    const items: FeedItem[] = [];
    for (const p of posts) {
      const url = cleanUrl(p.url);
      if (!url || !p.title || Number.isNaN(p.date.valueOf()) || p.date.valueOf() < cutoff) continue;
      if (p.date.valueOf() > Date.now() + 86_400_000) continue; // ignore bogus future dates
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

// ---------- main ----------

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

  const results = await pool(sources, CONCURRENCY, fetchSource);

  const items: FeedItem[] = [];
  const health: FeedFile['sources'] = [];
  for (const r of results) {
    const prevHealth = previous?.sources.find((s) => s.id === r.source.id);
    const kept = r.items ?? previous?.items.filter((i) => i.sourceId === r.source.id) ?? [];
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

  // Dedupe by id (same URL), newest first, capped.
  const seen = new Set<string>();
  const finalItems = items
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .slice(0, MAX_ITEMS);

  const next = feedFileSchema.parse({ generatedAt: now, sources: health, items: finalItems });

  // Report.
  const pad = (s: string, n: number) => s.padEnd(n);
  for (const s of health) {
    console.log(`${s.ok ? '✓' : '✗'} ${pad(s.company, 16)} ${String(s.itemCount).padStart(3)} posts${s.error ? `  (${s.error}${s.itemCount ? ', kept previous' : ''})` : ''}`);
  }
  const failed = health.filter((s) => !s.ok).length;
  console.log(`\n${finalItems.length} posts from ${health.length - failed}/${health.length} blogs`);

  // Only rewrite when something real changed, so the daily job doesn't commit noise.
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
