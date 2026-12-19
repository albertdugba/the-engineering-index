import { describe, expect, it } from 'vitest';
import { pageTitle, similarIncidents, type EntryLike } from './entry-seo';

const entry = (id: string, over: Partial<EntryLike['data']> = {}): EntryLike => ({
  id,
  data: {
    title: `Write-up ${id}`,
    company: id,
    kind: 'postmortem',
    domains: ['infra'],
    tags: [],
    publishedAt: new Date('2025-01-01'),
    incident: { date: new Date('2024-12-30'), rootCause: 'Something broke.' },
    ...over,
  },
});

describe('pageTitle', () => {
  it('builds an incident title from its search name and the month it happened', () => {
    const e = entry('honeycomb', {
      seoTitle: 'Honeycomb ingestion outage',
      incident: { date: new Date('2026-11-25'), rootCause: 'x' },
    });
    expect(pageTitle(e)).toBe('Honeycomb ingestion outage (Nov 2026): root cause and lessons');
  });

  it('uses the search name as it is for other kinds', () => {
    expect(pageTitle(entry('uber', { kind: 'migration', incident: undefined, seoTitle: 'Uber data lake move' }))).toBe(
      'Uber data lake move',
    );
  });

  it('falls back to the company and the article title, without repeating the company', () => {
    expect(pageTitle(entry('Acme', { title: 'Our outage' }))).toBe('Acme: Our outage');
    expect(pageTitle(entry('Acme', { title: 'Acme outage on 1 May' }))).toBe('Acme outage on 1 May');
  });
});

describe('similarIncidents', () => {
  const regex = (id: string, company = id) =>
    entry(id, {
      company,
      tags: ['regex', 'backtracking'],
      incident: { date: new Date('2020-01-01'), rootCause: 'A regex backtracked catastrophically and pinned CPUs.' },
    });
  const unrelated = (id: string) =>
    entry(id, {
      tags: ['power', 'cooling'],
      incident: { date: new Date('2020-01-01'), rootCause: 'A storm tripped the generators in the datacentre.' },
    });

  it('finds incidents with the same kind of failure and skips unrelated ones', () => {
    const all = [regex('so'), regex('cloudflare'), unrelated('azure'), unrelated('gcp')];
    expect(similarIncidents(all[0], all).map((e) => e.id)).toEqual(['cloudflare']);
  });

  it('keeps at most one from the same company', () => {
    const all = [
      regex('a', 'Acme'),
      regex('b', 'Acme'),
      regex('c', 'Acme'),
      regex('d', 'Other'),
      ...['e', 'f', 'g', 'h', 'i', 'j'].map(unrelated),
    ];
    const picked = similarIncidents(all[0], all);
    expect(picked.filter((e) => e.data.company === 'Acme')).toHaveLength(1);
    expect(picked.map((e) => e.id)).toContain('d');
  });

  it('matches plurals and the words inside tags', () => {
    const a = entry('a', { domains: ['security'], tags: ['secrets-rotation', 'oauth-tokens'] });
    const b = entry('b', { domains: ['security'], tags: ['secrets', 'token-rotation'] });
    const others = ['c', 'd', 'e', 'f'].map(unrelated);
    expect(similarIncidents(a, [a, b, ...others]).map((e) => e.id)).toEqual(['b']);
  });

  it('only applies to incidents', () => {
    const migration = entry('m', { kind: 'migration', tags: ['regex', 'backtracking'] });
    expect(similarIncidents(migration, [migration, regex('so')])).toEqual([]);
    expect(similarIncidents(regex('so'), [regex('so'), migration])).toEqual([]);
  });
});
