import { describe, expect, it } from 'vitest';
import type { FeedFile, FeedItem, Source } from '../src/lib/feed-schema.ts';
import {
  cleanUrl,
  decodeEntities,
  dropSharedImages,
  excerpt,
  failedFirst,
  feedImage,
  idFor,
  mergeFeed,
  metaImage,
  pageDate,
  pageLinks,
  pagePost,
  parseFeed,
  plainText,
  toItems,
  type RawPost,
} from './feed-parse.ts';

const source = (over: Partial<Source> = {}): Source => ({
  id: 'acme',
  company: 'Acme',
  blogUrl: 'https://acme.dev/blog',
  feedUrl: 'https://acme.dev/feed.xml',
  defaultDomains: [],
  requireMatch: false,
  format: 'feed',
  pageDates: false,
  ...over,
});

const post = (over: Partial<RawPost> = {}): RawPost => ({
  title: 'How we scaled Postgres',
  url: 'https://acme.dev/blog/postgres',
  date: new Date('2026-12-01T10:00:00Z'),
  summary: 'We sharded our database across many clusters to keep latency low.',
  ...over,
});

const item = (over: Partial<FeedItem> = {}): FeedItem => ({
  id: 'a1',
  sourceId: 'acme',
  company: 'Acme',
  title: 'A post',
  url: 'https://acme.dev/a',
  publishedAt: '2026-12-01T00:00:00.000Z',
  excerpt: '',
  kind: null,
  domains: [],
  ...over,
});

describe('parseFeed: RSS 2.0', () => {
  const xml = `<?xml version="1.0"?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
      <channel>
        <title>Acme Engineering</title>
        <item>
          <title><![CDATA[Scaling &amp; sharding at Acme]]></title>
          <link>https://acme.dev/blog/sharding?utm_source=rss</link>
          <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
          <description><![CDATA[<p>We <b>split</b> the database.</p><script>track()</script>]]></description>
          <media:content url="https://cdn.acme.dev/cover.png" medium="image" />
        </item>
        <item>
          <title>Second post</title>
          <guid isPermaLink="true">https://acme.dev/blog/second</guid>
          <pubDate>Mon, 30 Nov 2026 09:00:00 GMT</pubDate>
          <content:encoded><![CDATA[<p>Body</p><img src="https://cdn.acme.dev/second.jpg">]]></content:encoded>
        </item>
      </channel>
    </rss>`;

  it('reads title, link, date and a plain-text summary', () => {
    const [first] = parseFeed(xml);
    expect(first.title).toBe('Scaling & sharding at Acme');
    expect(first.url).toBe('https://acme.dev/blog/sharding?utm_source=rss');
    expect(first.date.toISOString()).toBe('2026-12-01T10:00:00.000Z');
    expect(first.summary).toBe('We split the database.');
  });

  it('takes the image from media:content', () => {
    expect(parseFeed(xml)[0].image).toBe('https://cdn.acme.dev/cover.png');
  });

  it('falls back to a permalink guid and to images in content:encoded', () => {
    const second = parseFeed(xml)[1];
    expect(second.url).toBe('https://acme.dev/blog/second');
    expect(second.summary).toBe('Body');
    expect(second.image).toBe('https://cdn.acme.dev/second.jpg');
  });

  it('does not use a guid marked isPermaLink="false" as the link', () => {
    const [p] = parseFeed(
      `<rss><channel><item><title>T</title><guid isPermaLink="false">abc-123</guid></item></channel></rss>`,
    );
    expect(p.url).toBe('');
  });
});

describe('parseFeed: Atom and RSS 1.0', () => {
  it('reads Atom entries, preferring the alternate link and the published date', () => {
    const [e] = parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title type="html">Inside our &lt;i&gt;build&lt;/i&gt; system</title>
        <link rel="self" href="https://acme.dev/entry.atom"/>
        <link rel="alternate" href="https://acme.dev/blog/build"/>
        <published>2026-11-20T08:00:00Z</published>
        <updated>2026-11-25T08:00:00Z</updated>
        <summary>Faster builds with remote caching.</summary>
      </entry>
    </feed>`);
    expect(e.title).toBe('Inside our build system');
    expect(e.url).toBe('https://acme.dev/blog/build');
    expect(e.date.toISOString()).toBe('2026-11-20T08:00:00.000Z');
    expect(e.summary).toBe('Faster builds with remote caching.');
  });

  it('falls back to the updated date when an Atom entry has no published date', () => {
    const [e] = parseFeed(
      `<feed><entry><title>T</title><link href="https://acme.dev/t"/><updated>2026-11-25T08:00:00Z</updated></entry></feed>`,
    );
    expect(e.date.toISOString()).toBe('2026-11-25T08:00:00.000Z');
  });

  it('reads RSS 1.0 (RDF) items with dc:date', () => {
    const [p] =
      parseFeed(`<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <item><title>RDF post</title><link>https://acme.dev/rdf</link><dc:date>2026-10-01T00:00:00Z</dc:date></item>
    </rdf:RDF>`);
    expect(p.title).toBe('RDF post');
    expect(p.date.toISOString()).toBe('2026-10-01T00:00:00.000Z');
  });

  it('returns no posts for something that is not a feed', () => {
    expect(parseFeed('<html><body>Not found</body></html>')).toEqual([]);
    expect(parseFeed('')).toEqual([]);
  });
});

describe('pageLinks', () => {
  const html = `
    <a href="/blog">Blog</a>
    <a class="card" href="/blog/building-agent-chip">Building Agent Chip</a>
    <a href="/blog/topic/technology/page/2">2</a>
    <a href="https://monzo.com/blog/building-agent-chip#top">again</a>
    <a href="/blog/eat/">Eat</a>
    <a href="/blog/fca-ai-live-testing-insights?utm_source=x">FCA</a>
    <a href="https://example.com/blog/elsewhere">elsewhere</a>`;

  it('keeps matching links once each, absolute and cleaned, in page order', () => {
    expect(
      pageLinks(html, 'https://monzo.com/blog/technology', '^https://monzo\\.com/blog/[a-z0-9-]+/?$', '/blog/eat/$'),
    ).toEqual(['https://monzo.com/blog/building-agent-chip', 'https://monzo.com/blog/fca-ai-live-testing-insights']);
  });

  it('skips the listing page itself', () => {
    expect(
      pageLinks('<a href="/blog/technology">Tech</a>', 'https://monzo.com/blog/technology', '/blog/[a-z-]+$'),
    ).toEqual([]);
  });
});

describe('pageDate', () => {
  it('prefers the meta tag, then structured data, then <time>, then a written date', () => {
    expect(
      pageDate('<meta property="article:published_time" content="2026-12-01T09:30:00Z"><time dateTime="2020-01-01">'),
    ).toEqual(new Date('2026-12-01T09:30:00Z'));
    expect(pageDate('<script>{"datePublished":"2026-11-02"}</script> June 3, 2020')).toEqual(new Date('2026-11-02'));
    expect(pageDate('<time dateTime="13 August 2026" class="date">')).toEqual(new Date('2026-08-13T12:00:00Z'));
    expect(pageDate('<div>December 10, 2026</div><div>December 3, 2026</div>')).toEqual(
      new Date('2026-12-10T12:00:00Z'),
    );
  });

  it('is null when the page has no date', () => {
    expect(pageDate('<p>No dates here, just 2026.</p>')).toBeNull();
  });
});

describe('pagePost', () => {
  const url = 'https://www.uber.com/us/en/blog/ai-vibe-coding/';
  it('reads title, summary, image and date from the page', () => {
    const html = `<head><title>Ignored | Uber</title>
      <meta data-rh="true" content="From Prompt to Solution &amp; More" property="og:title"/>
      <meta content="Discover Vibe." property="og:description"/>
      <meta content="https://tb-static.uber.com/prod/a.png" property="og:image"/></head>
      <body><div>December 10, 2026</div></body>`;
    expect(pagePost(html, url)).toEqual({
      title: 'From Prompt to Solution & More',
      url,
      date: new Date('2026-12-10T12:00:00Z'),
      summary: 'Discover Vibe.',
      image: 'https://tb-static.uber.com/prod/a.png',
    });
  });

  it('falls back to <title>, and leaves out a page with no date', () => {
    expect(pagePost('<title>Hello world</title><time datetime="2026-01-02">', url)?.title).toBe('Hello world');
    expect(pagePost('<title>Eat</title>', url)).toBeNull();
  });
});

describe('decodeEntities and plainText', () => {
  it('decodes named, decimal and hex entities and leaves unknown ones alone', () => {
    expect(decodeEntities('Q&amp;A &#8212; it&#x2019;s &hellip; &bogus;')).toBe('Q&A — it’s … &bogus;');
  });

  it('strips tags and drops scripts, styles, figures and code blocks entirely', () => {
    const html =
      '<p>Hello <a href="#">world</a></p><style>p{}</style><figure><img><figcaption>cap</figcaption></figure><pre>code()</pre><p>bye</p>';
    expect(plainText(html)).toBe('Hello world bye');
  });
});

describe('excerpt', () => {
  it('removes the "continue reading" and "appeared first on" tails that feeds add', () => {
    expect(excerpt('Short body. Continue reading on Acme Engineering »', 'T')).toBe('Short body.');
    expect(excerpt('Short body. The post Hello appeared first on Acme.', 'T')).toBe('Short body.');
  });

  it('drops the title when the summary repeats it', () => {
    expect(excerpt('How we scaled Postgres We sharded the database.', 'How we scaled Postgres')).toBe(
      'We sharded the database.',
    );
  });

  it('skips a byline at the start', () => {
    const s = 'By: Jane Doe | 5 min read. We moved every service onto a new deploy pipeline last spring.';
    expect(excerpt(s, 'T')).toBe('We moved every service onto a new deploy pipeline last spring.');
  });

  it('cuts long text at a word boundary with an ellipsis, within the schema limit', () => {
    const long = 'word '.repeat(100);
    const out = excerpt(long, 'T');
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(241);
    expect(out).not.toMatch(/\s…$/);
  });
});

describe('cleanUrl', () => {
  it('removes tracking parameters and the fragment, keeping real parameters', () => {
    expect(cleanUrl(' https://acme.dev/p?id=7&utm_source=rss&utm_medium=feed&source=rss----abc&sk=x#comments ')).toBe(
      'https://acme.dev/p?id=7',
    );
  });

  it('rejects non-web and malformed URLs', () => {
    expect(cleanUrl('javascript:alert(1)')).toBeNull();
    expect(cleanUrl('mailto:hi@acme.dev')).toBeNull();
    expect(cleanUrl('not a url')).toBeNull();
  });

  it('gives the same id to the same post with or without tracking parameters', () => {
    expect(idFor(cleanUrl('https://acme.dev/p?utm_source=x')!)).toBe(idFor(cleanUrl('https://acme.dev/p')!));
  });
});

describe('feedImage and metaImage', () => {
  it('skips tracking pixels, gifs and avatars and takes the first real image', () => {
    const html =
      '<img src="https://medium.com/_/stat?event=post"><img src="https://acme.dev/spin.gif"><img src="https://gravatar.com/x.png"><img src="https://cdn.acme.dev/real.jpg">';
    expect(feedImage({}, html)).toBe('https://cdn.acme.dev/real.jpg');
  });

  it('ignores non-image enclosures such as podcast audio', () => {
    expect(
      feedImage({ enclosure: { '@_url': 'https://acme.dev/ep.mp3', '@_type': 'audio/mpeg' } }, ''),
    ).toBeUndefined();
  });

  it('reads og:image in either attribute order and makes it absolute', () => {
    expect(metaImage('<meta content="/img/og.png" property="og:image">', 'https://acme.dev/blog/post')).toBe(
      'https://acme.dev/img/og.png',
    );
    expect(metaImage('<meta name="twitter:image" content="https://cdn.acme.dev/t.png">', 'https://acme.dev/')).toBe(
      'https://cdn.acme.dev/t.png',
    );
  });

  it('returns null when the page has no usable preview', () => {
    expect(metaImage('<meta property="og:title" content="Hi">', 'https://acme.dev/')).toBeNull();
    expect(
      metaImage('<meta property="og:image" content="https://acme.dev/pixel.gif">', 'https://acme.dev/'),
    ).toBeNull();
  });
});

describe('toItems', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');

  it('turns posts into classified items, newest first', () => {
    const items = toItems(
      source({ defaultDomains: ['fintech'] }),
      [post({ title: 'Older', url: 'https://acme.dev/old', date: new Date('2026-11-01T00:00:00Z') }), post()],
      now,
    );
    expect(items.map((i) => i.title)).toEqual(['How we scaled Postgres', 'Older']);
    expect(items[0]).toMatchObject({ sourceId: 'acme', company: 'Acme', publishedAt: '2026-12-01T10:00:00.000Z' });
    expect(items[0].domains[0]).toBe('fintech');
    expect(items[0].domains).toContain('databases');
  });

  it('drops posts with no title, a bad URL, an invalid date or a date in the future', () => {
    const items = toItems(
      source(),
      [
        post({ title: '' }),
        post({ url: 'javascript:void(0)' }),
        post({ date: new Date('nope') }),
        post({ date: new Date('2027-06-01T00:00:00Z') }),
        post({ url: 'https://acme.dev/ok' }),
      ],
      now,
    );
    expect(items.map((i) => i.url)).toEqual(['https://acme.dev/ok']);
  });

  it('keeps a post dated a few hours ahead (time zones), but not more than a day', () => {
    const items = toItems(source(), [post({ date: new Date(now + 3 * 3600_000) })], now);
    expect(items).toHaveLength(1);
  });

  it('filters out marketing posts for sources that require an engineering match', () => {
    const items = toItems(
      source({ requireMatch: true }),
      [
        post({
          title: 'Acme named a leader in the Gartner Magic Quadrant',
          url: 'https://acme.dev/gartner',
          summary: 'Big news.',
        }),
        post(),
      ],
      now,
    );
    expect(items.map((i) => i.url)).toEqual(['https://acme.dev/blog/postgres']);
  });

  it('keeps at most 50 posts per blog', () => {
    const many = Array.from({ length: 60 }, (_, n) =>
      post({ url: `https://acme.dev/p/${n}`, date: new Date(now - n * 3600_000) }),
    );
    expect(toItems(source(), many, now)).toHaveLength(50);
  });
});

describe('dropSharedImages', () => {
  it("removes a blog's generic banner used on 3 or more posts, and keeps real previews", () => {
    const items = [
      item({ id: '1', image: 'https://acme.dev/banner.png' }),
      item({ id: '2', image: 'https://acme.dev/banner.png' }),
      item({ id: '3', image: 'https://acme.dev/banner.png' }),
      item({ id: '4', image: 'https://acme.dev/unique.png' }),
      item({ id: '5', sourceId: 'other', image: 'https://acme.dev/banner.png' }),
    ];
    dropSharedImages(items);
    expect(items.map((i) => i.image)).toEqual([
      null,
      null,
      null,
      'https://acme.dev/unique.png',
      'https://acme.dev/banner.png',
    ]);
  });
});

const health = (id: string, lastSuccess: string | null, ok = true): FeedFile['sources'][number] => ({
  id,
  company: id,
  blogUrl: `https://${id}.dev`,
  ok,
  itemCount: 1,
  lastSuccess,
});

describe('failedFirst', () => {
  it('puts blogs that never loaded first, then the longest since their last success', () => {
    const previous: FeedFile = {
      generatedAt: '2026-12-09T00:00:00.000Z',
      sources: [
        health('a', '2026-12-09T06:00:00.000Z'),
        health('b', '2026-12-01T06:00:00.000Z'),
        health('c', null, false),
      ],
      items: [],
    };
    const order = failedFirst(
      [source({ id: 'a' }), source({ id: 'b' }), source({ id: 'c' }), source({ id: 'new' })],
      previous,
    );
    expect(order.map((s) => s.id)).toEqual(['c', 'new', 'b', 'a']);
  });
});

describe('mergeFeed', () => {
  const now = '2026-12-09T12:00:00.000Z';
  const a = source({ id: 'a', company: 'A' });
  const b = source({ id: 'b', company: 'B' });
  const previous: FeedFile = {
    generatedAt: '2026-12-08T00:00:00.000Z',
    sources: [health('a', '2026-12-08T06:00:00.000Z'), health('b', '2026-12-08T06:00:00.000Z')],
    items: [
      item({ id: 'a-old', sourceId: 'a', publishedAt: '2026-11-01T00:00:00.000Z' }),
      item({ id: 'a-same', sourceId: 'a', publishedAt: '2026-11-15T00:00:00.000Z', image: 'https://a.dev/kept.png' }),
      item({ id: 'b-old', sourceId: 'b', publishedAt: '2026-11-10T00:00:00.000Z' }),
    ],
  };

  it('keeps earlier posts and the last success time for a blog that failed', () => {
    const { items, health: h } = mergeFeed(
      [a, b],
      [
        { source: a, items: [] },
        { source: b, error: 'HTTP 429' },
      ],
      previous,
      now,
    );
    expect(items.map((i) => i.id)).toContain('b-old');
    expect(h.find((s) => s.id === 'b')).toMatchObject({
      ok: false,
      error: 'HTTP 429',
      itemCount: 1,
      lastSuccess: '2026-12-08T06:00:00.000Z',
    });
  });

  it("keeps a skipped blog's posts and health exactly as they were", () => {
    const { items, health: h } = mergeFeed([a, b], [{ source: a, items: [] }], previous, now);
    expect(items.map((i) => i.id)).toContain('b-old');
    expect(h.find((s) => s.id === 'b')).toEqual(previous.sources[1]);
  });

  it('adds fresh posts, keeps earlier ones that fell out of the feed, and records success', () => {
    const fresh = [item({ id: 'a-new', sourceId: 'a', publishedAt: '2026-12-08T00:00:00.000Z' })];
    const { items, health: h } = mergeFeed([a, b], [{ source: a, items: fresh }], previous, now);
    expect(items.filter((i) => i.sourceId === 'a').map((i) => i.id)).toEqual(['a-new', 'a-same', 'a-old']);
    expect(h.find((s) => s.id === 'a')).toMatchObject({ ok: true, itemCount: 3, lastSuccess: now });
  });

  it("keeps an earlier post's preview image when the fresh copy has none", () => {
    const fresh = [item({ id: 'a-same', sourceId: 'a', publishedAt: '2026-11-15T00:00:00.000Z' })];
    const { items } = mergeFeed([a], [{ source: a, items: fresh }], previous, now);
    expect(items.find((i) => i.id === 'a-same')?.image).toBe('https://a.dev/kept.png');
  });

  it('keeps a post at its first date when the feed re-dates it later', () => {
    const fresh = [
      item({ id: 'a-same', sourceId: 'a', publishedAt: '2026-12-09T00:58:55.000Z' }),
      item({ id: 'a-old', sourceId: 'a', publishedAt: '2026-10-30T00:00:00.000Z' }),
    ];
    const { items } = mergeFeed([a], [{ source: a, items: fresh }], previous, now);
    expect(items.find((i) => i.id === 'a-same')?.publishedAt).toBe('2026-11-15T00:00:00.000Z');
    expect(items.find((i) => i.id === 'a-old')?.publishedAt).toBe('2026-10-30T00:00:00.000Z');
  });

  it('sorts everything newest first and removes duplicates across blogs', () => {
    const dupe = item({ id: 'shared', sourceId: 'a', publishedAt: '2026-12-05T00:00:00.000Z' });
    const { items } = mergeFeed(
      [a, b],
      [
        { source: a, items: [dupe] },
        { source: b, items: [{ ...dupe, sourceId: 'b' }] },
      ],
      previous,
      now,
    );
    expect(items.filter((i) => i.id === 'shared')).toHaveLength(1);
    const dates = items.map((i) => i.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('works on the very first run, with no previous feed', () => {
    const { items, health: h } = mergeFeed([a], [{ source: a, items: [item({ id: 'x' })] }], null, now);
    expect(items).toHaveLength(1);
    expect(h[0]).toMatchObject({ ok: true, lastSuccess: now });
  });
});
