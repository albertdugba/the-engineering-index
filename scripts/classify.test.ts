import { describe, expect, it } from 'vitest';
import { classify } from './classify.ts';

const c = (title: string, summary = '', defaults: Parameters<typeof classify>[2] = []) =>
  classify(title, summary, defaults);

describe('classify: kind (from the title only)', () => {
  it.each([
    ['Postmortem: database outage on March 3', 'postmortem'],
    ['Incident report for the January 5 outage', 'postmortem'],
    ['Service disruption in eu-west-1', 'incident'],
    ['How we migrated from MySQL to Postgres', 'migration'],
    ['Inside our Kafka pipeline', 'architecture'],
    ['How we run on-call at Acme', 'practice'],
  ] as const)('%s → %s', (title, kind) => {
    expect(c(title).kind).toBe(kind);
  });

  it('prefers postmortem over incident when both match', () => {
    expect(c('Postmortem of the outage').kind).toBe('postmortem');
  });

  it('ignores the summary when deciding the kind', () => {
    expect(c('Our new search page', 'This post is a postmortem of an outage').kind).toBeNull();
  });
});

describe('classify: topics', () => {
  it('puts the blog’s default topics first', () => {
    expect(c('Reducing p99 latency by 40%', '', ['fintech']).domains).toEqual(['fintech', 'performance']);
  });

  it('ranks topics named in the title ahead of ones only in the summary', () => {
    const { domains } = c(
      'Improving React Native app startup',
      'We used AI agents, Kubernetes, Postgres, Kafka and tracing to cut cold starts.',
    );
    expect(domains).toHaveLength(4);
    expect(domains.slice(0, 2)).toEqual(['frontend', 'mobile']);
  });

  it('never returns more than 4 topics or the same topic twice', () => {
    const { domains } = c('AI, payments, Kubernetes, Kafka, Postgres, security, React and iOS', '', ['ai', 'fintech']);
    expect(domains.length).toBeLessThanOrEqual(4);
    expect(new Set(domains).size).toBe(domains.length);
  });

  it('does not treat A/B testing or pen testing as Testing', () => {
    expect(c('We improved A/B testing for checkout').domains).not.toContain('testing');
    expect(c('Pen testing our API').domains).not.toContain('testing');
    expect(c('How we use Playwright for flaky tests').domains).toContain('testing');
  });

  it('does not treat system design or Figma’s engineering posts as Design', () => {
    expect(c('Designing a distributed rate limiter').domains).not.toContain('design');
    expect(c('How Figma manages sandboxes at scale').domains).not.toContain('design');
    expect(c('Our design system tokens').domains).toContain('design');
  });

  it('tags search, developer experience and languages from the title only', () => {
    expect(c('Under the hood of our search engine').domains).toContain('search');
    expect(c('Building a transformer-based recommender').domains).toContain('search');
    expect(c('Nine months of DevEx improvement').domains).toContain('developer-experience');
    expect(c('Shops monorepo five years later: a tale of Bazel').domains).toContain('developer-experience');
    expect(c('How Go 1.24 swiss tables saved us memory').domains).toContain('languages');
    expect(c('How we migrated our static analyzer from Java to Rust').domains).toContain('languages');
    expect(c('Our C++ mocking library').domains).toContain('languages');

    expect(c('Faster previews', 'The new engine is written in Rust and works in your IDE.').domains).toEqual([]);
  });

  it('keeps the new topics from misreading common phrases', () => {
    expect(c('Searching for our next CTO').domains).not.toContain('search');
    expect(c('Our recommendations for on-call').domains).not.toContain('search');
    expect(c('RAG for support answers').domains).not.toContain('search');
    expect(c('Copilot is #1 among coding agents').domains).not.toContain('developer-experience');
    expect(c('Build tool-calling parsers with agents').domains).not.toContain('developer-experience');
    expect(c('Stock up in the new Rust shop').domains).not.toContain('languages');
    expect(c('Ready to go: our launch').domains).not.toContain('languages');
  });

  it('adds the new topics after the older ones, so the cap of 4 keeps those', () => {
    const { domains } = c('Rewriting our Kafka, Postgres and Kubernetes services in Rust', '', ['fintech']);

    expect(domains).toEqual(['fintech', 'cloud', 'data', 'databases']);
  });

  it('matches whole words, case-insensitively', () => {
    expect(c('Moving to AWS').domains).toContain('cloud');
    expect(c('Our new drawstring bags').domains).not.toContain('cloud');
  });
});

describe('classify: engineering filter', () => {
  it('passes engineering posts', () => {
    expect(c('How we scaled our database').engineering).toBe(true);
    expect(c('Postmortem: login errors').engineering).toBe(true);
    expect(c('Resiliency at Chase, Part 3: APIs and Microservices That Refuse to Quit').engineering).toBe(true);
  });

  it('rejects marketing and announcement posts even when they mention engineering words', () => {
    expect(c('Acme named a leader in the Gartner Magic Quadrant for infrastructure').engineering).toBe(false);
    expect(c('Join our webinar on Kubernetes performance').engineering).toBe(false);
    expect(c('Acme announces new pricing').engineering).toBe(false);
    expect(c("eBay Honored at Fast Company's Innovation by Design Awards").engineering).toBe(false);
    expect(c('Next at Chase Connect — December 2026').engineering).toBe(false);
    expect(c('"Friday Five" Featuring Kaylee Edwards, Senior Engineer').engineering).toBe(false);
  });

  it('judges by the title, so a marketing summary full of engineering words is not enough', () => {
    expect(c('Factory and Databricks', 'Deploy agents at scale with low-latency inference').engineering).toBe(false);
    expect(
      c('Our data plane doesn’t run on Postgres anymore', 'How we moved our data plane to object storage').engineering,
    ).toBe(true);
  });

  it('rejects partnerships, launches, events and explainers', () => {
    expect(c('Cognition and McKinsey form an alliance to help enterprises scale AI').engineering).toBe(false);
    expect(c('pg_pinecone now deploys on Render in one click').engineering).toBe(false);
    expect(c('The Radish AI team joins Lovable to scale agentic capabilities').engineering).toBe(false);
    expect(c('How to choose the best speech to text API for your use case').engineering).toBe(false);
    expect(c('Everything We Talked About at O11yDay London 2026: recap').engineering).toBe(false);
    expect(c('Stock Up in the New Rust Shop! Enjoy a 20% Sale').engineering).toBe(false);
  });
});
