/**
 * Checks that every curated entry's original link still works.
 *
 *   npm run links
 *
 * For each entry's `url`:
 *   - 2xx                          → linkStatus: ok
 *   - permanent redirect (301/308) → url updated to the new address, linkStatus: ok
 *   - 404 / 410 / domain gone      → linkStatus: broken (the site then points readers to archiveUrl)
 *   - anything else (403, 406, 429, 5xx, timeouts) → left as it was. Many blogs block
 *     automated requests or have bad moments; we only flip to "broken" on clear evidence.
 * Files only change when a link's status or address changes (`lastChecked` records when), so
 * a week where everything still works produces no diff and no pull request.
 *
 * In CI this runs weekly and opens a pull request with any changes, so a person reviews
 * every URL change before it goes live.
 */
import { getField, readEntryFiles, setField, sleep, today } from './frontmatter.ts';

const UA = 'Mozilla/5.0 (compatible; eng-postmortems-linkcheck/1.0)';
const MAX_HOPS = 6;

type Verdict =
  | { kind: 'ok'; finalUrl: string; movedPermanently: boolean }
  | { kind: 'broken'; reason: string }
  | { kind: 'unknown'; reason: string };

async function check(url: string): Promise<Verdict> {
  let current = url;
  let permanent = true; // stays true only if every hop is a permanent redirect
  let hops = 0;
  try {
    for (;;) {
      const res = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': UA, Accept: 'text/html,*/*;q=0.8' },
        signal: AbortSignal.timeout(20_000),
      });
      await res.body?.cancel();
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        if (++hops > MAX_HOPS) return { kind: 'unknown', reason: 'too many redirects' };
        if (res.status !== 301 && res.status !== 308) permanent = false;
        current = new URL(res.headers.get('location')!, current).toString();
        continue;
      }
      if (res.ok) return { kind: 'ok', finalUrl: current, movedPermanently: hops > 0 && permanent };
      if (res.status === 404 || res.status === 410) return { kind: 'broken', reason: `HTTP ${res.status}` };
      return { kind: 'unknown', reason: `HTTP ${res.status}` };
    }
  } catch (err) {
    const e = err as Error & { cause?: { code?: string } };
    if (e.cause?.code === 'ENOTFOUND') return { kind: 'broken', reason: 'domain not found' };
    return { kind: 'unknown', reason: e.name === 'TimeoutError' ? 'timed out' : (e.cause?.code ?? e.message) };
  }
}

/**
 * Treat trivial differences as the same address: http→https, a trailing slash, or a
 * country/language prefix added from the checker's location (e.g. uber.com/blog/… →
 * uber.com/gb/en/blog/…). Readers elsewhere would be sent somewhere else, so it isn't a move.
 */
function normalise(raw: string): string {
  const u = new URL(raw.replace(/^http:/, 'https:'));
  u.pathname = u.pathname.replace(/^\/[a-z]{2}(?:[-_][a-z]{2})?\/(?:[a-z]{2}(?:[-_][a-z]{2})?\/)?(?=.)/i, '/').replace(/\/$/, '');
  return `${u.host}${u.pathname}${u.search}`;
}
const same = (a: string, b: string) => normalise(a) === normalise(b);

async function main() {
  const entries = await readEntryFiles();
  const counts = { ok: 0, moved: 0, broken: 0, unknown: 0 };

  for (const entry of entries) {
    const url = getField(entry.frontmatter, 'url')!;
    const status = getField(entry.frontmatter, 'linkStatus') ?? 'ok';
    const verdict = await check(url);
    let fm = entry.frontmatter;
    const mark = (s: 'ok' | 'broken') => {
      fm = setField(fm, 'linkStatus', s, 'url');
      fm = setField(fm, 'lastChecked', today(), 'linkStatus');
    };

    if (verdict.kind === 'ok') {
      if (verdict.movedPermanently && !same(verdict.finalUrl, url)) {
        fm = setField(fm, 'url', verdict.finalUrl, 'title');
        mark('ok');
        counts.moved++;
        console.log(`→ ${entry.file}  moved: ${url}\n      to ${verdict.finalUrl}`);
      } else {
        if (status !== 'ok') mark('ok'); // it came back
        counts.ok++;
        console.log(`✓ ${entry.file}${status !== 'ok' ? '  (working again)' : ''}`);
      }
    } else if (verdict.kind === 'broken') {
      counts.broken++;
      console.log(`✗ ${entry.file}  BROKEN (${verdict.reason})${getField(fm, 'archiveUrl') ? '' : '  and no archive link!'}`);
      if (status !== 'broken') mark('broken');
    } else {
      counts.unknown++;
      console.log(`? ${entry.file}  couldn't tell (${verdict.reason}), left unchanged`);
    }

    await entry.save(fm);
    await sleep(500);
  }

  console.log(`\n${counts.ok} ok, ${counts.moved} moved, ${counts.broken} broken, ${counts.unknown} couldn't tell`);
}

await main();
