// Search-facing helpers for entry pages: the <title> people see in search results, and links from
// one incident to other companies' incidents with the same kind of failure.
import { INCIDENT_KINDS, type Domain, type Kind } from './taxonomy';

export interface EntryLike {
  id: string;
  data: {
    title: string;
    company: string;
    kind: Kind;
    domains: readonly Domain[];
    tags: readonly string[];
    publishedAt: Date;
    seoTitle?: string;
    incident?: { date: Date; rootCause: string };
  };
}

const isIncident = (e: EntryLike) => INCIDENT_KINDS.includes(e.data.kind);

const monthYear = (d: Date) => d.toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' });

const withCompany = ({ title, company }: EntryLike['data']) =>
  title.toLowerCase().startsWith(company.toLowerCase()) ? title : `${company}: ${title}`;

/**
 * The page title, written the way people search: "Honeycomb ingestion outage (Nov 2026): root cause
 * and lessons". Uses the entry's `seoTitle`; without one, the company and the article's own title.
 */
export function pageTitle(entry: EntryLike): string {
  const { seoTitle, incident } = entry.data;
  if (!seoTitle) return withCompany(entry.data);
  if (isIncident(entry) && incident) return `${seoTitle} (${monthYear(incident.date)}): root cause and lessons`;
  return seoTitle;
}

// Words that say nothing about what failed.
const STOP = new Set(
  `about after again against also because before being between both caused could during each every from
  have into just made many more most much only other over same should since some such than that their
  them then there these they this those through under until very were what when where which while
  with would without`.split(/\s+/),
);

/**
 * What an incident is about: its topics and tags (prefixed, so they count apart from words) and the
 * words of its root cause, e.g. "topic:security", "tag:regex", "backtracking".
 */
function failureTerms(e: EntryLike): Set<string> {
  // The words inside tags count too, so "secrets-rotation" and "secrets" share "secret".
  const text = `${e.data.incident?.rootCause ?? ''} ${e.data.tags.join(' ').replace(/-/g, ' ')}`.toLowerCase();
  const words = (text.match(/[a-z0-9][a-z0-9.]{2,}/g) ?? []).filter((w) => !STOP.has(w)).map(singular);
  return new Set([...e.data.domains.map((d) => `topic:${d}`), ...e.data.tags.map((t) => `tag:${t}`), ...words]);
}

/** "tokens" → "token", so plurals match. Leaves short words ("dns", "aws") and "-ss" endings alone. */
const singular = (w: string) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

/** How telling each term is: rare ones ("backtracking") count far more than common ones ("traffic"). */
function rarity(sets: Set<string>[]): (term: string) => number {
  const seenIn = new Map<string, number>();
  for (const set of sets) for (const t of set) seenIn.set(t, (seenIn.get(t) ?? 0) + 1);
  return (term) => Math.log((sets.length + 1) / (seenIn.get(term) ?? 1));
}

/** Below this, two incidents only share common words, not a failure. */
const MIN_SIMILARITY = 5;

/**
 * Other incidents with the same kind of failure, mostly from other companies. Shared topics, tags and
 * root-cause words count by how rare they are among incidents, tags double. At most one from the same
 * company.
 */
export function similarIncidents<T extends EntryLike>(entry: T, all: readonly T[], limit = 4): T[] {
  if (!isIncident(entry)) return [];
  const incidents = all.filter(isIncident);
  const termsOf = new Map(incidents.map((e) => [e.id, failureTerms(e)]));
  const weight = rarity([...termsOf.values()]);
  const mine = termsOf.get(entry.id) ?? failureTerms(entry);

  const ranked = incidents
    .filter((o) => o.id !== entry.id)
    .map((o) => {
      let score = 0;
      for (const t of termsOf.get(o.id)!) if (mine.has(t)) score += weight(t) * (t.startsWith('tag:') ? 2 : 1);
      return { o, score };
    })
    .filter(({ score }) => score >= MIN_SIMILARITY)
    .sort((a, b) => b.score - a.score || b.o.data.publishedAt.valueOf() - a.o.data.publishedAt.valueOf());

  const out: T[] = [];
  let sameCompany = 0;
  for (const { o } of ranked) {
    if (o.data.company === entry.data.company && sameCompany++ >= 1) continue;
    out.push(o);
    if (out.length === limit) break;
  }
  return out;
}
