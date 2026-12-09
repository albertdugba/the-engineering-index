// The pure parts of the feed refresh: parsing RSS and Atom, cleaning text and URLs, picking preview
// images, turning a feed into items, and merging a run's results with the previous feed.json.
// No network or file access here, so all of it is covered by tests (scripts/feed-parse.test.ts).
import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { classify } from './classify.ts';
import type { FeedFile, FeedItem, Source } from '../src/lib/feed-schema.ts';

export const PER_SOURCE = 50;
export const EXCERPT_CHARS = 240;

export const asArray = <T>(x: T | T[] | undefined | null): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

export function text(node: unknown): string {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === 'object') {
    const o = node as Record<string, unknown>;
    return text(o['#text'] ?? o.__cdata ?? '');
  }
  return '';
}

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  copy: '©',
  reg: '®',
  trade: '™',
  middot: '·',
};
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

export function plainText(html: string): string {
  return decodeEntities(
    html.replace(/<(script|style|figure|figcaption|pre)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const BYLINE = /\||\bAuthors?\s*:|\bBy\s*:/;

export function excerpt(s: string, title: string): string {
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

export function cleanUrl(raw: string): string | null {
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

export const idFor = (url: string) => createHash('sha1').update(url).digest('hex').slice(0, 12);

export interface RawPost {
  title: string;
  url: string;
  date: Date;
  summary: string;
  image?: string;
}

export const NOT_A_PREVIEW = /\/_\/stat\?|feedburner|pixel|gravatar|\.gif(\?|$)|emoji|\/avatar|1x1|spacer/i;

export function feedImage(it: Record<string, any>, html: string): string | undefined {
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

export function atomLink(links: unknown): string {
  const list = asArray(links as Record<string, string> | Record<string, string>[]);
  const pick = list.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? list[0];
  return pick?.['@_href'] ?? text(pick);
}

export function parseFeed(xml: string): RawPost[] {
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

export interface SourceResult {
  source: Source;
  items?: FeedItem[];
  error?: string;
  /** Not fetched this run (see --only): keep what the last run had. */
  skipped?: boolean;
}

/** A feed's posts as feed items: cleaned, classified, newest first, at most PER_SOURCE. */
export function toItems(source: Source, posts: RawPost[], now = Date.now()): FeedItem[] {
  const items: FeedItem[] = [];
  for (const p of posts) {
    const url = cleanUrl(p.url);
    if (!url || !p.title || Number.isNaN(p.date.valueOf())) continue;
    // A date more than a day ahead is a broken feed, not a scoop.
    if (p.date.valueOf() > now + 86_400_000) continue;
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
  return items.slice(0, PER_SOURCE);
}

/** The og:image or twitter:image from a page's <head>, made absolute. */
export function metaImage(html: string, pageUrl: string): string | null {
  for (const tag of html.match(/<meta[^>]+>/gi) ?? []) {
    if (!/(property|name)=["'](og:image|og:image:url|twitter:image)["']/i.test(tag)) continue;
    const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
    if (!content) continue;
    try {
      const abs = cleanUrl(new URL(decodeEntities(content), pageUrl).toString());
      if (abs && !NOT_A_PREVIEW.test(abs)) return abs;
    } catch {
      // A malformed URL in one tag: try the next.
    }
  }
  return null;
}

/** A blog's generic banner on 3+ of its posts isn't a preview of any of them: drop it (in place). */
export function dropSharedImages(items: FeedItem[]) {
  const bySource = new Map<string, Map<string, number>>();
  for (const i of items) {
    if (!i.image) continue;
    const counts = bySource.get(i.sourceId) ?? new Map<string, number>();
    counts.set(i.image, (counts.get(i.image) ?? 0) + 1);
    bySource.set(i.sourceId, counts);
  }
  for (const i of items) if (i.image && (bySource.get(i.sourceId)?.get(i.image) ?? 0) >= 3) i.image = null;
}

/** Medium blogs ordered so the ones that failed last time, or never loaded, are fetched first. */
export function failedFirst(sources: Source[], previous: FeedFile | null): Source[] {
  const lastOk = (s: Source) => previous?.sources.find((h) => h.id === s.id)?.lastSuccess ?? '';
  return [...sources].sort((a, b) => lastOk(a).localeCompare(lastOk(b)));
}

/**
 * Combine this run's results with the previous feed. A blog that failed or wasn't fetched keeps its
 * earlier posts; one that loaded gets its fresh posts plus any earlier ones that fell out of its feed.
 * Items come back newest first with duplicates (the same URL from two blogs) removed.
 */
export function mergeFeed(
  sources: Source[],
  fetched: SourceResult[],
  previous: FeedFile | null,
  now: string,
): { items: FeedItem[]; health: FeedFile['sources'] } {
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
    const fresh = (r.items ?? []).map((i) =>
      i.image || !earlierImage.has(i.id) ? i : { ...i, image: earlierImage.get(i.id) },
    );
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
    .filter((i) => {
      if (seen.has(i.id)) return false;
      seen.add(i.id);
      return true;
    });
  return { items: finalItems, health };
}
