// Picks the home page's featured entries ("Start here") automatically, as a mix: a couple of
// postmortems, some AI work and other engineering write-ups, mostly recent ones. Within each slot,
// entries are ranked by a score from how they did on Hacker News (src/data/hn.json, refreshed weekly
// by scripts/fetch-hn.ts), how severe the incident was, how in-depth and how recent they are.
// At most one per company. An entry's `featured` flag overrides all this: true always features it,
// false never does.
import type { Difficulty, Domain, Kind, Severity } from './taxonomy';

export type HnFile = Record<string, { points: number; comments: number }>;

export interface Candidate {
  id: string;
  company: string;
  kind: Kind;
  domains: readonly Domain[];
  publishedAt: Date;
  difficulty: Difficulty;
  severity?: Severity;
  featured?: boolean;
}

const isIncident = (c: Candidate) => c.kind === 'postmortem' || c.kind === 'incident';
const isAi = (c: Candidate) => !isIncident(c) && c.domains.some((d) => d === 'ai' || d === 'ml');

/**
 * The mix, in the order slots are filled: the lead story plus the six cards under it. Postmortems
 * compete on score alone, so the classics still get in; the others prefer posts from the last
 * FRESH_DAYS, so the page shows what teams are building now.
 */
export const SLOTS: { name: string; count: number; match: (c: Candidate) => boolean; freshFirst: boolean }[] = [
  { name: 'postmortems', count: 2, match: isIncident, freshFirst: false },
  { name: 'AI', count: 2, match: isAi, freshFirst: true },
  { name: 'engineering', count: 3, match: (c) => !isIncident(c) && !isAi(c), freshFirst: true },
];
export const FEATURED_COUNT = SLOTS.reduce((n, s) => n + s.count, 0);
/** Nothing published before this is featured (unless flagged `featured: true`): older write-ups stay in the library. */
export const FEATURED_SINCE = new Date('2023-01-01T00:00:00Z');
/** A post from a company not on the featured list (src/data/featured-companies.yaml) needs this many HN points. */
export const MIN_HN_POINTS = 200;
/** "Recent" for the AI and engineering slots. */
export const FRESH_DAYS = 365;
/**
 * Each slot rotates daily through its best (count × POOL_FACTOR) candidates, so the page changes
 * from day to day without dropping below that standard. The site rebuilds at least twice a day.
 */
export const POOL_FACTOR = 2;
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
 * The featured entries, newest first. Entries flagged `featured: true` go in first (each taking a
 * slot it fits); then each slot is filled from its pool of best matches, starting at a point that
 * moves with `day`, one entry per company. If the library can't fill a slot, the remaining places
 * go to the best-scoring entries left.
 */
export function pickFeatured<T extends Candidate>(
  candidates: T[],
  hn: HnFile,
  now = Date.now(),
  day = Math.floor(now / 86_400_000),
  /** Companies whose write-ups can be featured; others need MIN_HN_POINTS. Leave out to allow anyone. */
  companies?: ReadonlySet<string>,
): T[] {
  const goodEnough = (c: T) => !companies || companies.has(c.company) || (hn[c.id]?.points ?? 0) >= MIN_HN_POINTS;
  const eligible = candidates.filter(
    (c) => c.featured === true || (c.featured !== false && c.publishedAt >= FEATURED_SINCE && goodEnough(c)),
  );
  const byScore = [...eligible].sort((a, b) => score(b, hn, now) - score(a, hn, now) || a.id.localeCompare(b.id));
  const fresh = (c: T) => now - c.publishedAt.valueOf() < FRESH_DAYS * 86_400_000;

  const picked: T[] = [];
  const filled = new Map(SLOTS.map((slot) => [slot, 0]));
  const taken = (c: T) => picked.includes(c) || picked.some((p) => p.company === c.company);
  // Flagged entries first, each counted against the first slot with room that it fits.
  for (const c of eligible.filter((e) => e.featured === true)) {
    if (picked.length >= FEATURED_COUNT) break;
    picked.push(c);
    const slot = SLOTS.find((s) => s.match(c) && filled.get(s)! < s.count);
    if (slot) filled.set(slot, filled.get(slot)! + 1);
  }
  for (const slot of SLOTS) {
    const ranked = (slot.freshFirst ? [...byScore.filter(fresh), ...byScore.filter((c) => !fresh(c))] : byScore).filter(
      (c) => slot.match(c) && c.featured !== true,
    );
    const pool = ranked.slice(0, slot.count * POOL_FACTOR);
    const start = pool.length ? day % pool.length : 0;
    const order = [...pool.slice(start), ...pool.slice(0, start), ...ranked.slice(pool.length)];
    for (const c of order) {
      if (filled.get(slot)! >= slot.count || picked.length >= FEATURED_COUNT) break;
      if (!slot.match(c) || taken(c)) continue;
      picked.push(c);
      filled.set(slot, filled.get(slot)! + 1);
    }
  }
  // Places a slot couldn't fill go to the best of the rest, write-ups before more postmortems.
  for (const c of [...byScore.filter((c) => !isIncident(c)), ...byScore.filter(isIncident)]) {
    if (picked.length >= FEATURED_COUNT) break;
    if (!taken(c)) picked.push(c);
  }
  return picked.sort((a, b) => b.publishedAt.valueOf() - a.publishedAt.valueOf());
}
