// Picks the home page's featured entries automatically. Each library entry gets a score from how it
// did on Hacker News (src/data/hn.json, refreshed weekly by scripts/fetch-hn.ts), how severe the
// incident was, how in-depth it is and how recent it is; the best-scoring ones are featured, with at
// most one per company and a mix of kinds. An entry's `featured` flag overrides the score:
// true always features it, false never does.
import type { Difficulty, Kind, Severity } from './taxonomy';

export type HnFile = Record<string, { points: number; comments: number }>;

export interface Candidate {
  id: string;
  company: string;
  kind: Kind;
  publishedAt: Date;
  difficulty: Difficulty;
  severity?: Severity;
  featured?: boolean;
}

/** How many entries are featured: the lead story plus the six cards under it. */
export const FEATURED_COUNT = 7;
/** At most this many featured entries of one kind, so it isn't all outages. */
export const MAX_PER_KIND = 3;
/** A new entry gets a boost that fades to nothing over this many days. */
const RECENT_DAYS = 180;

const SEVERITY_SCORE: Record<Severity, number> = { critical: 1.5, major: 0.75, minor: 0 };
const DIFFICULTY_SCORE: Record<Difficulty, number> = { 'deep-dive': 0.5, intermediate: 0.25, intro: 0 };

/** The same page, ignoring http/https, www, a trailing slash, the query and the fragment. */
export function sameUrl(a: string, b: string): boolean {
  const norm = (raw: string) => {
    try {
      const u = new URL(raw);
      return `${u.host.replace(/^www\./, '').toLowerCase()}${u.pathname.replace(/\/+$/, '')}`;
    } catch {
      return raw;
    }
  };
  return norm(a) === norm(b);
}

/**
 * Hacker News counts most: 100 points adds 6, 1,000 points adds 9 (log scale, so one viral post
 * doesn't drown out everything else). Severity, depth and recency add up to about 4 between them.
 */
export function score(c: Candidate, hn: HnFile, now = Date.now()): number {
  const { points = 0, comments = 0 } = hn[c.id] ?? {};
  const ageDays = (now - c.publishedAt.valueOf()) / 86_400_000;
  const recency = ageDays >= 0 && ageDays < RECENT_DAYS ? 2 * (1 - ageDays / RECENT_DAYS) : 0;
  return (
    3 * Math.log10(1 + points) +
    0.5 * Math.log10(1 + comments) +
    (c.severity ? SEVERITY_SCORE[c.severity] : 0) +
    DIFFICULTY_SCORE[c.difficulty] +
    recency
  );
}

/**
 * The featured entries, best first: those flagged `featured: true`, then the highest scores, skipping
 * any flagged `featured: false`, a second entry from the same company, or a kind already used
 * MAX_PER_KIND times. If the rules leave too few, they're relaxed rather than featuring fewer.
 */
export function pickFeatured<T extends Candidate>(
  candidates: T[],
  hn: HnFile,
  now = Date.now(),
  count = FEATURED_COUNT,
): T[] {
  const eligible = candidates.filter((c) => c.featured !== false);
  const ranked = [...eligible].sort(
    (a, b) =>
      Number(b.featured === true) - Number(a.featured === true) ||
      score(b, hn, now) - score(a, hn, now) ||
      a.id.localeCompare(b.id),
  );
  const picked: T[] = [];
  const add = (strict: boolean) => {
    for (const c of ranked) {
      if (picked.length >= count) return;
      if (picked.includes(c)) continue;
      const forced = c.featured === true;
      if (strict && !forced) {
        if (picked.some((p) => p.company === c.company)) continue;
        if (picked.filter((p) => p.kind === c.kind).length >= MAX_PER_KIND) continue;
      }
      picked.push(c);
    }
  };
  add(true);
  add(false);
  return picked;
}
