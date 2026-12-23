import { describe, expect, it } from 'vitest';
import { faviconPath, initials } from './company-mark';
import { noResults, preview, prettyDate, renderResult, type PagefindResult } from './search-results';

const blog = (meta: PagefindResult['meta'] = {}): PagefindResult => ({
  url: 'https://example.com/post',
  excerpt: 'pagefind <mark>excerpt</mark>',
  meta: { title: 'Scaling Kafka', company: 'Datadog', date: '2025-02-19', external: 'true', ...meta },
});
const writeup = (meta: PagefindResult['meta'] = {}): PagefindResult => ({
  url: '/entries/gitlab-2017/',
  excerpt: 'pagefind <mark>excerpt</mark>',
  meta: { title: 'GitLab database outage', company: 'GitLab', date: '2017-02-01', kind: 'Postmortem', ...meta },
});

describe('company marks', () => {
  it('takes two initials from two words, or the first two letters of one', () => {
    expect(initials('Monzo Bank')).toBe('MB');
    expect(initials('Stripe')).toBe('ST');
    expect(initials('Booking.com')).toBe('BC');
  });

  it('finds a favicon by slug', () => {
    expect(faviconPath('Booking.com', new Set(['booking-com']))).toBe('/favicons/booking-com.png');
    expect(faviconPath('Booking.com', ['booking-com'])).toBe('/favicons/booking-com.png');
    expect(faviconPath('Nobody', new Set())).toBeUndefined();
  });
});

describe('preview', () => {
  it('marks the query in the summary', () => {
    expect(preview(blog({ summary: 'Running Kafka at scale' }), 'kafka')).toBe('Running <mark>Kafka</mark> at scale');
  });

  it('shows nothing for a blog post with no summary, rather than its keyword list', () => {
    expect(preview(blog(), 'kafka')).toBe('');
  });

  it("falls back to Pagefind's excerpt for a write-up with no summary", () => {
    expect(preview(writeup(), 'outage')).toBe('pagefind <mark>excerpt</mark>');
  });
});

describe('renderResult', () => {
  it('opens a blog post in a new tab with an arrow, and a write-up in place', () => {
    const b = renderResult(blog(), '', new Set());
    expect(b).toContain('target="_blank" rel="noopener"');
    expect(b).toContain('↗');
    expect(b).toContain('Linked');
    const w = renderResult(writeup(), '', new Set());
    expect(w).not.toContain('target="_blank"');
    expect(w).toContain('search-type is-writeup');
    expect(w).toContain('Postmortem');
  });

  it("labels an incident's date and its publication date apart", () => {
    const html = renderResult(writeup({ date: '2026-12-07', incident: '2026-11-25' }), '', new Set());
    expect(html).toContain('Incident 25 Nov 2026');
    expect(html).toContain('Published 7 Dec 2026');
  });

  it('escapes titles, companies and urls', () => {
    const html = renderResult(blog({ title: '<img src=x onerror=alert(1)>', company: 'A&B' }), '', new Set());
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('A&amp;B');
  });

  it('uses the favicon when there is one, else initials', () => {
    expect(renderResult(blog(), '', new Set(['datadog']))).toContain('src="/favicons/datadog.png"');
    expect(renderResult(blog(), '', new Set())).toContain('>DA</span>');
  });

  it('clamps the preview to two lines: no display utility may override line-clamp', () => {
    const html = renderResult(blog({ summary: 'Kafka' }), 'kafka', new Set());
    const preview = html.match(/class="([^"]*line-clamp-2[^"]*)"/)![1].split(' ');
    expect(preview).not.toContain('block');
  });

  it('formats the date', () => {
    expect(prettyDate('2025-02-19')).toBe('19 Feb 2025');
    expect(renderResult(blog({ date: undefined }), '', new Set())).not.toMatch(/\d{4}<\/span>/);
  });
});

describe('noResults', () => {
  it('names the query, and offers to clear filters only when some are on', () => {
    expect(noResults('kafka', false)).toMatchObject({ title: 'No results for “kafka”', action: undefined });
    expect(noResults('', true)).toMatchObject({ title: 'Nothing matches these filters', action: 'clear' });
  });
});
