import { describe, expect, it } from 'vitest';
import { pickFeatured, sameUrl, score, type Candidate, type HnFile } from './featured';

const now = Date.parse('2026-12-11T00:00:00Z');
const old = new Date('2020-01-01');

const entry = (id: string, over: Partial<Candidate> = {}): Candidate => ({
  id,
  company: id,
  kind: 'postmortem',
  publishedAt: old,
  difficulty: 'intro',
  ...over,
});

describe('sameUrl', () => {
  it('ignores scheme, www, a trailing slash, query and fragment', () => {
    expect(sameUrl('http://www.Example.com/post/?utm_source=hn#top', 'https://example.com/post')).toBe(true);
    expect(sameUrl('https://example.com/post', 'https://example.com/other')).toBe(false);
  });
});

describe('score', () => {
  it('counts Hacker News most, on a log scale', () => {
    const hn: HnFile = { a: { points: 1000, comments: 0 }, b: { points: 100, comments: 0 } };
    expect(score(entry('a'), hn, now)).toBeCloseTo(9, 1);
    expect(score(entry('b'), hn, now)).toBeCloseTo(6, 1);
    expect(score(entry('c'), hn, now)).toBe(0);
  });

  it('adds severity, depth and a recency boost that fades over six months', () => {
    const fresh = entry('a', { publishedAt: new Date(now), severity: 'critical', difficulty: 'deep-dive' });
    expect(score(fresh, {}, now)).toBeCloseTo(1.5 + 0.5 + 2);
    const ninetyDays = entry('b', { publishedAt: new Date(now - 90 * 86_400_000) });
    expect(score(ninetyDays, {}, now)).toBeCloseTo(1);
  });
});

describe('pickFeatured', () => {
  const hn: HnFile = Object.fromEntries(
    ['a', 'b', 'c', 'd', 'e'].map((id, i) => [id, { points: 1000 - i * 100, comments: 0 }]),
  );

  it('picks the best scores first, up to the count', () => {
    const list = ['e', 'c', 'a', 'd', 'b'].map((id) => entry(id, { kind: id < 'c' ? 'postmortem' : 'architecture' }));
    expect(pickFeatured(list, hn, now, 3).map((c) => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('features flagged entries first and never ones flagged false', () => {
    const list = [entry('a', { featured: false }), entry('b'), entry('z', { featured: true })];
    expect(pickFeatured(list, hn, now, 2).map((c) => c.id)).toEqual(['z', 'b']);
  });

  it('takes one entry per company and at most three of a kind, unless that leaves too few', () => {
    const list = [
      entry('a', { company: 'Acme' }),
      entry('b', { company: 'Acme' }),
      entry('c'),
      entry('d'),
      entry('e', { kind: 'architecture' }),
    ];
    // a, c, d are postmortems (b is the same company as a), so the fourth pick is e; then b fills in.
    expect(pickFeatured(list, hn, now, 5).map((c) => c.id)).toEqual(['a', 'c', 'd', 'e', 'b']);
  });
});
