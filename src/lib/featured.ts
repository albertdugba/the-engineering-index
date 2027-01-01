// Picks the home page's featured entries automatically, as a mix of postmortems, AI work and other
// engineering write-ups. Only posts many people already found worth reading get in: each needs enough
// points on Hacker News (src/data/hn.json, refreshed weekly by scripts/fetch-hn.ts). They are ranked by
// a score from those points, how severe the incident was, how in-depth and how recent they are, and the
// selection changes every ROTATE_DAYS. At most one per company. An entry's `featured` flag overrides
// all this: true always features it, false never does.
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

/** The mix, in the order slots are filled: the lead story plus the six cards under it. */
export const SLOTS: { name: string; count: number; match: (c: Candidate) => boolean }[] = [
  { name: 'postmortems', count: 3, match: isIncident },
  { name: 'AI', count: 2, match: isAi },
  { name: 'engineering', count: 2, match: (c) => !isIncident(c) && !isAi(c) },
];
export const FEATURED_COUNT = SLOTS.reduce((n, s) => n + s.count, 0);
/** Nothing published before this is featured (unless flagged `featured: true`): older write-ups stay in the library. */
export const FEATURED_SINCE = new Date('2023-01-01T00:00:00Z');
/** Hacker News points a post needs to be featured, for companies in src/data/featured-companies.yaml. */
export const MIN_HN_POINTS = 50;
/** The same, for everyone else. */
export const MIN_HN_POINTS_UNLISTED = 100;
/** How long a selection stays up before the next one. */
export const ROTATE_DAYS = 3;
export const rotationPeriod = (now: number) => Math.floor(now / (ROTATE_DAYS * 86_400_000));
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

/** Entries good enough to feature, best first. */
function eligibleEntries<T extends Candidate>(
  candidates: T[],
  hn: HnFile,
  now: number,
  companies?: ReadonlySet<string>,
): T[] {
  const popular = (c: T) =>
    (hn[c.id]?.points ?? 0) >= (!companies || companies.has(c.company) ? MIN_HN_POINTS : MIN_HN_POINTS_UNLISTED);
  return candidates
    .filter((c) => c.featured === true || (c.featured !== false && c.publishedAt >= FEATURED_SINCE && popular(c)))
    .sort((a, b) => score(b, hn, now) - score(a, hn, now) || a.id.localeCompare(b.id));
}

/**
 * The lead story for a period: a postmortem, then another kind of write-up, and so on, each working
 * down its own list from the best, so none leads again until the rest of its list has had a turn.
 */
export function pickLead<T extends Candidate>(
  candidates: T[],
  hn: HnFile,
  now = Date.now(),
  period = rotationPeriod(now),
  /** Companies held to the lower bar. Leave out to hold everyone to it. */
  companies?: ReadonlySet<string>,
): T | undefined {
  const eligible = eligibleEntries(candidates, hn, now, companies);
  const incidents = eligible.filter(isIncident);
  const others = eligible.filter((c) => !isIncident(c));
  if (!incidents.length || !others.length) return eligible[period % eligible.length];
  const list = period % 2 ? others : incidents;
  return list[Math.floor(period / 2) % list.length];
}

/**
 * The featured entries, newest first. The lead and entries flagged `featured: true` go in first (each
 * taking a slot it fits); then each slot is filled from the entries that fit it, starting one further
 * along every period. If the library can't fill a slot, the remaining places go to the best left.
 */
export function pickFeatured<T extends Candidate>(
  candidates: T[],
  hn: HnFile,
  now = Date.now(),
  period = rotationPeriod(now),
  companies?: ReadonlySet<string>,
  lead?: T,
): T[] {
  const eligible = eligibleEntries(candidates, hn, now, companies);
  const picked: T[] = [];
  const filled = new Map(SLOTS.map((slot) => [slot, 0]));
  const taken = (c: T) => picked.some((p) => p.company === c.company);
  const first = [...(lead ? [lead] : []), ...eligible.filter((c) => c.featured === true && c !== lead)];
  for (const c of first.slice(0, FEATURED_COUNT)) {
    picked.push(c);
    const slot = SLOTS.find((s) => s.match(c) && filled.get(s)! < s.count);
    if (slot) filled.set(slot, filled.get(slot)! + 1);
  }
  for (const slot of SLOTS) {
    const fits = eligible.filter((c) => slot.match(c));
    const start = fits.length ? period % fits.length : 0;
    for (const c of [...fits.slice(start), ...fits.slice(0, start)]) {
      if (filled.get(slot)! >= slot.count || picked.length >= FEATURED_COUNT) break;
      if (taken(c)) continue;
      picked.push(c);
      filled.set(slot, filled.get(slot)! + 1);
    }
  }
  for (const c of eligible) {
    if (picked.length >= FEATURED_COUNT) break;
    if (!taken(c)) picked.push(c);
  }
  return picked.sort((a, b) => b.publishedAt.valueOf() - a.publishedAt.valueOf());
}
