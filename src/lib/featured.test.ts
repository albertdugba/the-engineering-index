import { describe, expect, it } from 'vitest';
import { pickFeatured, sameUrl, score, type Candidate, type HnFile } from './featured';

const now = Date.parse('2026-12-11T00:00:00Z');
const old = new Date('2023-06-01');

const entry = (id: string, over: Partial<Candidate> = {}): Candidate => ({
  id,
  company: id,
  kind: 'postmortem',
  domains: ['infra'],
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
  const recent = (days: number) => new Date(now - days * 86_400_000);
  const viral: HnFile = { 'pm-old': { points: 2000, comments: 0 }, 'eng-old': { points: 2000, comments: 0 } };
  const library = [
    entry('pm-old', { severity: 'critical' }),
    entry('pm-new', { publishedAt: recent(30), severity: 'major' }),
    entry('pm-minor', { severity: 'minor' }),
    entry('ai-1', { kind: 'architecture', domains: ['ai'], publishedAt: recent(10) }),
    entry('ai-2', { kind: 'practice', domains: ['ml'], publishedAt: recent(200) }),
    entry('ai-3', { kind: 'practice', domains: ['ai'], publishedAt: recent(300) }),
    entry('eng-old', { kind: 'architecture' }),
    entry('eng-1', { kind: 'migration', publishedAt: recent(50) }),
    entry('eng-2', { kind: 'architecture', publishedAt: recent(100) }),
    entry('eng-3', { kind: 'practice', publishedAt: recent(150) }),
  ];

  it('mixes 2 postmortems, 2 AI and 3 engineering posts, recent ones first, newest first', () => {
    const ids = pickFeatured(library, viral, now, 0).map((c) => c.id);
    expect(ids).toHaveLength(7);
    // The viral old postmortem still gets in; the viral old architecture post loses to recent ones.
    expect(ids).toContain('pm-old');
    expect(ids).toContain('pm-new');
    expect(ids).not.toContain('eng-old');
    expect(ids.slice(0, 3)).toEqual(['ai-1', 'pm-new', 'eng-1']);
    expect(ids.filter((id) => id.startsWith('ai')).length).toBeGreaterThanOrEqual(2);
  });

  it("rotates through each slot's best candidates from day to day, keeping the mix", () => {
    const big = [
      ...library,
      entry('ai-4', { kind: 'architecture', domains: ['ai'], publishedAt: recent(20) }),
      entry('pm-4', { publishedAt: recent(60), severity: 'critical' }),
    ];
    const day0 = pickFeatured(big, viral, now, 0).map((c) => c.id);
    const day1 = pickFeatured(big, viral, now, 1).map((c) => c.id);
    expect(day1).not.toEqual(day0);
    for (const ids of [day0, day1]) {
      expect(ids).toHaveLength(7);
      expect(ids.filter((id) => id.startsWith('pm')).length).toBe(2);
      expect(ids.filter((id) => id.startsWith('ai')).length).toBe(2);
    }
  });

  it('leaves out anything published before 2023 unless it is flagged', () => {
    const list = [...library, entry('pm-2019', { publishedAt: new Date('2019-07-02'), severity: 'critical' })];
    const hn: HnFile = { ...viral, 'pm-2019': { points: 9000, comments: 0 } };
    expect(pickFeatured(list, hn, now, 0).map((c) => c.id)).not.toContain('pm-2019');
    const flagged = list.map((c) => (c.id === 'pm-2019' ? { ...c, featured: true } : c));
    expect(pickFeatured(flagged, hn, now, 0).map((c) => c.id)).toContain('pm-2019');
  });

  it('only features listed companies, or posts that did well on Hacker News', () => {
    const listed = new Set(['pm-new', 'ai-1', 'eng-1']);
    const ids = pickFeatured(library, viral, now, 0, listed).map((c) => c.id);
    // pm-old and eng-old aren't listed but have 2,000 HN points; the rest of the unlisted ones are out.
    expect(ids.sort()).toEqual(['ai-1', 'eng-1', 'eng-old', 'pm-new', 'pm-old']);
  });

  it('takes one entry per company', () => {
    const list = [
      ...library,
      entry('ai-dup', { company: 'ai-1', kind: 'architecture', domains: ['ai'], publishedAt: recent(1) }),
    ];
    const picked = pickFeatured(list, viral, now, 0);
    expect(new Set(picked.map((c) => c.company)).size).toBe(picked.length);
  });

  it('features flagged entries and never ones flagged false', () => {
    const list = library.map((c) =>
      c.id === 'eng-old' ? { ...c, featured: true } : c.id === 'pm-old' ? { ...c, featured: false } : c,
    );
    const ids = pickFeatured(list, viral, now, 0).map((c) => c.id);
    expect(ids).toContain('eng-old');
    expect(ids).not.toContain('pm-old');
  });

  it('fills up with the best entries left when a slot cannot be filled', () => {
    const noAi = library.filter((c) => !c.id.startsWith('ai'));
    expect(pickFeatured(noAi, viral, now, 0)).toHaveLength(7);
  });
});
