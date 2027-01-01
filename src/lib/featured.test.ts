import { describe, expect, it } from 'vitest';
import {
  MIN_HN_POINTS,
  pickFeatured,
  pickLead,
  ROTATE_DAYS,
  rotationPeriod,
  sameUrl,
  score,
  type Candidate,
  type HnFile,
} from './featured';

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

const library = [
  ...['pm-1', 'pm-2', 'pm-3', 'pm-4'].map((id) => entry(id)),
  ...['ai-1', 'ai-2', 'ai-3'].map((id) => entry(id, { kind: 'architecture', domains: ['ai'] })),
  ...['eng-1', 'eng-2', 'eng-3'].map((id) => entry(id, { kind: 'migration' })),
];
const points = (ids: string[], n = 300): HnFile =>
  Object.fromEntries(ids.map((id) => [id, { points: n, comments: 0 }]));
const popular = points(library.map((c) => c.id));
const ids = (list: Candidate[]) => list.map((c) => c.id);
const count = (list: string[], prefix: string) => list.filter((id) => id.startsWith(prefix)).length;

describe('rotationPeriod', () => {
  it('changes once every ROTATE_DAYS', () => {
    const start = rotationPeriod(now) * ROTATE_DAYS * 86_400_000;
    expect(rotationPeriod(start + ROTATE_DAYS * 86_400_000 - 1)).toBe(rotationPeriod(start));
    expect(rotationPeriod(start + ROTATE_DAYS * 86_400_000)).toBe(rotationPeriod(start) + 1);
  });
});

describe('pickLead', () => {
  it('alternates postmortems with other write-ups and repeats none until its list has had a turn', () => {
    const leads = [0, 1, 2, 3, 4, 5, 6, 7].map((p) => pickLead(library, popular, now, p)!.id);
    expect(leads.map((id) => id.startsWith('pm'))).toEqual([true, false, true, false, true, false, true, false]);
    expect(new Set(leads).size).toBe(8);
  });

  it('never leads with a post few people read', () => {
    const hn = { ...popular, 'pm-1': { points: MIN_HN_POINTS - 1, comments: 0 } };
    const leads = Array.from({ length: 30 }, (_, p) => pickLead(library, hn, now, p)!.id);
    expect(leads).not.toContain('pm-1');
  });
});

describe('pickFeatured', () => {
  it('mixes 3 postmortems, 2 AI and 2 engineering posts, and changes between periods', () => {
    const [a, b] = [0, 1].map((p) => ids(pickFeatured(library, popular, now, p)));
    expect(b).not.toEqual(a);
    for (const list of [a, b]) expect([count(list, 'pm'), count(list, 'ai'), count(list, 'eng')]).toEqual([3, 2, 2]);
  });

  it('counts the lead in the mix', () => {
    const lead = library.find((c) => c.id === 'ai-3')!;
    const list = ids(pickFeatured(library, popular, now, 0, undefined, lead));
    expect(list).toContain('ai-3');
    expect([list.length, count(list, 'ai')]).toEqual([7, 2]);
  });

  it('shows fewer posts rather than ones below the bar, however new they are', () => {
    const fresh = entry('fresh', { publishedAt: new Date(now), severity: 'critical' });
    expect(ids(pickFeatured([...library, fresh], points(['pm-1', 'eng-1']), now, 0)).sort()).toEqual(['eng-1', 'pm-1']);
  });

  it('asks more points of companies that are not on the list', () => {
    const list = pickFeatured(library, points(['pm-1', 'pm-2'], 60), now, 0, new Set(['pm-1']));
    expect(ids(list)).toEqual(['pm-1']);
  });

  it('leaves out anything published before 2023 unless it is flagged', () => {
    const pm2019 = entry('pm-2019', { publishedAt: new Date('2019-07-02') });
    const hn = points(['pm-2019', 'pm-1'], 9000);
    expect(ids(pickFeatured([...library, pm2019], hn, now, 0))).toEqual(['pm-1']);
    expect(ids(pickFeatured([...library, { ...pm2019, featured: true }], hn, now, 0))).toContain('pm-2019');
  });

  it('takes one entry per company', () => {
    const dup = entry('ai-dup', { company: 'ai-1', kind: 'architecture', domains: ['ai'] });
    const picked = pickFeatured([...library, dup], { ...popular, ...points(['ai-dup']) }, now, 0);
    expect(new Set(picked.map((c) => c.company)).size).toBe(picked.length);
  });

  it('features flagged entries and never ones flagged false', () => {
    const list = library.map((c) =>
      c.id === 'eng-3' ? { ...c, featured: true } : c.id === 'pm-1' ? { ...c, featured: false } : c,
    );
    const picked = ids(pickFeatured(list, { ...popular, 'eng-3': { points: 0, comments: 0 } }, now, 0));
    expect(picked).toContain('eng-3');
    expect(picked).not.toContain('pm-1');
  });
});
