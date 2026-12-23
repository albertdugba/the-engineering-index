import { describe, expect, it } from 'vitest';
import type { FeedFile, FeedItem, Source } from '../src/lib/feed-schema.ts';
import { healthReport } from './feed-health-report.ts';

const now = Date.parse('2026-12-11T00:00:00Z');
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

const source = (id: string): Source => ({
  id,
  company: id.toUpperCase(),
  blogUrl: `https://${id}.dev/blog`,
  feedUrl: `https://${id}.dev/feed`,
  defaultDomains: [],
  requireMatch: false,
  format: 'feed',
  pageDates: false,
});
const item = (sourceId: string, publishedAt: string): FeedItem => ({
  id: `${sourceId}-${publishedAt}`,
  sourceId,
  company: sourceId,
  title: 't',
  url: `https://${sourceId}.dev/p`,
  publishedAt,
  excerpt: '',
  kind: null,
  domains: [],
});
const health = (id: string, ok: boolean, lastSuccess: string | null, error?: string): FeedFile['sources'][number] => ({
  id,
  company: id,
  blogUrl: `https://${id}.dev/blog`,
  ok,
  itemCount: 1,
  lastSuccess,
  ...(error ? { error } : {}),
});

describe('healthReport', () => {
  it('is empty when every blog loads and posted recently', () => {
    const feed: FeedFile = {
      generatedAt: daysAgo(0),
      sources: [health('a', true, daysAgo(0))],
      items: [item('a', daysAgo(5))],
    };
    expect(healthReport([source('a')], feed, now)).toBe('');
  });

  it('reports blogs failing for 3+ days, not a one-off failure', () => {
    const feed: FeedFile = {
      generatedAt: daysAgo(0),
      sources: [health('a', false, daysAgo(1), 'HTTP 429'), health('b', false, daysAgo(4), 'HTTP 404')],
      items: [item('a', daysAgo(5)), item('b', daysAgo(5))],
    };
    const report = healthReport([source('a'), source('b')], feed, now);
    expect(report).toContain('**B** (`b`): HTTP 404; last loaded 4 days ago');
    expect(report).not.toContain('**A**');
  });

  it('lists blogs that just went quiet first, and all quiet ones in a collapsed list', () => {
    const feed: FeedFile = {
      generatedAt: daysAgo(0),
      sources: ['new', 'old', 'none'].map((id) => health(id, true, daysAgo(0))),
      items: [item('new', daysAgo(190)), item('old', daysAgo(900))],
    };
    const report = healthReport([source('new'), source('old'), source('none')], feed, now);
    const [fresh, all] = report.split('<details>');
    expect(fresh).toContain('**NEW**');
    expect(fresh).not.toContain('**OLD**');
    expect(all).toContain('**OLD**');
    expect(all).toContain('**NONE** (`none`): no posts at all');
  });
});
