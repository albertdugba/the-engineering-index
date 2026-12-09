import { describe, expect, it } from 'vitest';
import { searchKeywords } from './search-keywords.ts';

describe('searchKeywords', () => {
  it('adds the other names for what a post mentions', () => {
    expect(searchKeywords('A k8s rollout')).toEqual(expect.arrayContaining(['kubernetes', 'k8s']));
    expect(searchKeywords('LLM evals')).toContain('large language model');
    expect(searchKeywords('Postgres replication')).toEqual(expect.arrayContaining(['postgresql', 'pg']));
  });

  it('matches case-insensitively', () => {
    expect(searchKeywords('KUBERNETES')).toContain('k8s');
  });

  it('matches whole words only', () => {
    expect(searchKeywords('arcade games')).not.toContain('rca');
    expect(searchKeywords('the slowest path')).not.toContain('slo');
  });

  it('never matches on the "also" words, which are everyday words too', () => {
    expect(searchKeywords('we sell in retail stores')).toEqual([]);
    expect(searchKeywords('Go services')).toEqual([]);
  });

  it('returns each word once and nothing for unrelated text', () => {
    const words = searchKeywords('Kubernetes k8s kubernetes');
    expect(new Set(words).size).toBe(words.length);
    expect(searchKeywords('A quiet afternoon')).toEqual([]);
  });
});
