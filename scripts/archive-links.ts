/**
 * Fills in `archiveUrl` for curated entries that don't have one yet, so every
 * entry has a Wayback Machine backup in case the original post disappears.
 *
 *   npm run archive            # entries missing an archive link
 *   npm run archive -- --all   # refresh every entry's archive link
 *
 * For each entry it asks the Wayback Machine for its latest successful capture.
 * If there is none, it requests a fresh capture (Save Page Now) and uses that.
 * Only `archiveUrl` in the frontmatter is touched.
 */
import { getField, readEntryFiles, setField, sleep } from './frontmatter.ts';

const UA = 'eng-postmortems-archiver/1.0';
const refreshAll = process.argv.includes('--all');

async function latestCapture(url: string): Promise<string | undefined> {
  const api = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`;
  const res = await fetch(api, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`availability API ${res.status}`);
  const data = (await res.json()) as {
    archived_snapshots?: { closest?: { available: boolean; status: string; url: string } };
  };
  const snap = data.archived_snapshots?.closest;
  if (snap?.available && snap.status === '200') return snap.url.replace(/^http:/, 'https:');
  return undefined;
}

async function requestCapture(url: string): Promise<string | undefined> {
  // Anonymous Save Page Now: the response is redirected to the new snapshot.
  const res = await fetch(`https://web.archive.org/save/${url}`, {
    headers: { 'User-Agent': UA },
    redirect: 'follow',
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) return undefined;
  return res.url.includes('/web/') ? res.url.replace(/^http:/, 'https:') : undefined;
}

async function main() {
  const entries = await readEntryFiles();
  let updated = 0;
  const failed: string[] = [];

  for (const entry of entries) {
    const url = getField(entry.frontmatter, 'url');
    if (!url) {
      failed.push(`${entry.file}: no url`);
      continue;
    }
    if (getField(entry.frontmatter, 'archiveUrl') && !refreshAll) continue;

    try {
      let archive = await latestCapture(url);
      let how = 'found';
      if (!archive) {
        archive = await requestCapture(url);
        how = 'captured';
      }
      if (!archive) {
        failed.push(`${entry.file}: no snapshot and capture failed`);
        continue;
      }
      if (await entry.save(setField(entry.frontmatter, 'archiveUrl', archive, 'url'))) updated++;
      console.log(`✓ ${entry.file}  (${how})  ${archive}`);
    } catch (err) {
      failed.push(`${entry.file}: ${(err as Error).message}`);
    }
    await sleep(1500); // be polite to archive.org
  }

  console.log(`\n${updated} updated, ${failed.length} failed`);
  for (const f of failed) console.log(`✗ ${f}`);
  if (failed.length) process.exitCode = 1;
}

await main();
