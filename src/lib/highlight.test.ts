import { describe, expect, it } from 'vitest';
import { escapeHtml, highlight } from './highlight.ts';

describe('escapeHtml', () => {
  it('escapes the five HTML-special characters', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
    );
  });
});

describe('highlight', () => {
  it('marks query words from the start of a word to its end', () => {
    expect(highlight('We migrated the database', 'migrat')).toBe('We <mark>migrated</mark> the database');
  });

  it('marks several words, case-insensitively', () => {
    expect(highlight('Kafka and Postgres', 'postgres KAFKA')).toBe('<mark>Kafka</mark> and <mark>Postgres</mark>');
  });

  it('does not match inside a word', () => {
    expect(highlight('the database', 'base')).toBe('the database');
  });

  it('escapes the text, and never marks inside an escaped entity', () => {
    expect(highlight('Q&A about <b>amp</b>', 'amp')).toBe('Q&amp;A about &lt;b&gt;<mark>amp</mark>&lt;/b&gt;');
    expect(highlight('Tom & Jerry', 'quot lt gt 39')).toBe('Tom &amp; Jerry');
  });

  it('ignores one-letter words and an empty query', () => {
    expect(highlight('a b c', 'a')).toBe('a b c');
    expect(highlight('<x>', '   ')).toBe('&lt;x&gt;');
  });

  it('treats regex characters in the query as plain text', () => {
    expect(() => highlight('C++ (and more)', 'c++ (and [x')).not.toThrow();
    expect(highlight('price $5.00', '$5')).toBe('price $5.00');
  });

  it('handles non-English letters', () => {
    expect(highlight('Café résumé', 'caf résu')).toBe('<mark>Café</mark> <mark>résumé</mark>');
  });
});
