// Picks the feed posts most worth turning into library entries, for the daily auto-draft workflow.
// It only suggests: each pick is drafted by AI and opened as a pull request for a person to review.
//
//   node scripts/pick-candidates.ts [--max 2] [--days 7] [--exclude urls.txt] [--json]
//
// --exclude: a file of URLs to skip, one per line (the workflow passes every URL already drafted,
// including rejected drafts, so nothing is drafted twice).
import { readFile, appendFile } from 'node:fs/promises';
import { getField, readEntryFiles } from './frontmatter.ts';
import type { FeedFile, FeedItem } from '../src/lib/feed-schema.ts';

const FEED = new URL('../src/data/feed.json', import.meta.url);

// Not write-up material: news, marketing, events and podcasts.
const SKIP =
  /\b(podcast|episode|webinar|livestream|announc\w*|introducing|now available|generally available|launch(es|ing)?|release notes|we['’]re hiring|hiring|careers?|event|conference|meetup|recap|newsletter|roundup|this week|customer stor(y|ies)|partner(s|ship)?|award|chats? with|interview)\b/i;

// Titles that usually mean a substantial engineering write-up.
const STRONG =
  /\b(post-?mortem|incident|outage|root cause|degraded|downtime|lessons|how we|why we|what we learned|migrat\w*|rewr\w*|rebuil\w*|scal\w*|architecture|deep dive|under the hood|inside|behind the scenes|from scratch|at scale)\b/i;

const KIND_SCORE: Record<string, number> = {
  postmortem: 6,
  incident: 5,
  architecture: 3,
  migration: 3,
  practice: 1,
};

const MIN_SCORE = 3;

function parseArgs(argv: string[]) {
  const args = { max: 2, days: 7, exclude: '', json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--max') args.max = Number(argv[++i]);
    else if (a === '--days') args.days = Number(argv[++i]);
    else if (a === '--exclude') args.exclude = argv[++i] ?? '';
    else if (a === '--json') args.json = true;
  }
  if (!Number.isInteger(args.max) || args.max < 0 || args.max > 10) throw new Error('--max must be 0 to 10');
  if (!(args.days > 0)) throw new Error('--days must be positive');
  return args;
}

const norm = (u: string) => {
  try {
    const url = new URL(u);
    url.hash = '';
    url.search = '';
    return `${url.host.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}`.toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
};

function score(item: FeedItem): number {
  const text = `${item.title} ${item.excerpt}`;
  if (SKIP.test(item.title)) return 0;
  let s = item.kind ? (KIND_SCORE[item.kind] ?? 0) : 0;
  if (STRONG.test(item.title)) s += 2;
  else if (STRONG.test(text)) s += 1;
  // Longer excerpts tend to come from long-form posts rather than short updates.
  if (item.excerpt.length > 180) s += 1;
  return s;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const feed = JSON.parse(await readFile(FEED, 'utf8')) as FeedFile;

  const seen = new Set<string>();
  for (const e of await readEntryFiles()) {
    const url = getField(e.frontmatter, 'url');
    if (url) seen.add(norm(url));
  }
  if (args.exclude) {
    const text = await readFile(args.exclude, 'utf8').catch(() => '');
    for (const m of text.matchAll(/https?:\/\/[^\s)<>"']+/g)) seen.add(norm(m[0]));
  }

  const since = Date.now() - args.days * 86_400_000;
  const ranked = feed.items
    .filter((i) => Date.parse(i.publishedAt) >= since && !seen.has(norm(i.url)))
    .map((item) => ({ item, score: score(item) }))
    .filter((c) => c.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || Date.parse(b.item.publishedAt) - Date.parse(a.item.publishedAt));

  // At most one per company, so one busy blog can't take every slot.
  const picks: typeof ranked = [];
  const companies = new Set<string>();
  for (const c of ranked) {
    if (picks.length >= args.max) break;
    if (companies.has(c.item.company)) continue;
    companies.add(c.item.company);
    picks.push(c);
  }

  const out = picks.map(({ item }) => ({ url: item.url, company: item.company, title: item.title }));
  if (args.json) console.log(JSON.stringify(out));
  else {
    console.log(`${ranked.length} candidates in the last ${args.days} days; picked ${out.length}.`);
    for (const { item, score } of picks) console.log(`  ${score}  ${item.company}: ${item.title}\n     ${item.url}`);
  }
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `picks=${JSON.stringify(out)}\n`);
}

main().catch((err) => {
  console.error(`✗ ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
