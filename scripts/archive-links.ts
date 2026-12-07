/**
 * Fills in `archiveUrl` for curated entries that don't have one yet, so every
 * entry has a Wayback Machine backup in case the original post disappears.
 *
 *   npm run archive            # entries missing an archive link
 *   npm run archive -- --all   # refresh every entry's archive link
 *
 * For each entry it asks the Wayback Machine for its latest successful capture.
 * If there is none, it requests a fresh capture (Save Page Now) and uses that.
 * Only the frontmatter is touched: `archiveUrl` and `lastChecked`.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ENTRIES_DIR = new URL('../src/content/entries/', import.meta.url).pathname;
const UA = 'eng-postmortems-archiver/1.0';
const refreshAll = process.argv.includes('--all');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Read a top-level scalar from YAML frontmatter (good enough for our simple, flat keys). */
function getField(frontmatter: string, key: string): string | undefined {
  const m = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  return m?.[1].trim().replace(/^["']|["']$/g, '');
}

/** Set or insert a top-level key, placing new keys right after `after`. */
function setField(frontmatter: string, key: string, value: string, after: string): string {
  const line = `${key}: ${value}`;
  const existing = new RegExp(`^${key}:.*$`, 'm');
  if (existing.test(frontmatter)) return frontmatter.replace(existing, line);
  return frontmatter.replace(new RegExp(`^(${after}:.*)$`, 'm'), `$1\n${line}`);
}

async function latestCapture(url: string): Promise<string | undefined> {
  const api = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`;
  const res = await fetch(api, { headers: { 'User-Agent': UA } });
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
  });
  if (!res.ok) return undefined;
  return res.url.includes('/web/') ? res.url.replace(/^http:/, 'https:') : undefined;
}

async function main() {
  const files = (await readdir(ENTRIES_DIR)).filter((f) => /\.mdx?$/.test(f)).sort();
  const today = new Date().toISOString().slice(0, 10);
  let updated = 0;
  const failed: string[] = [];

  for (const file of files) {
    const path = join(ENTRIES_DIR, file);
    const text = await readFile(path, 'utf8');
    const match = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!match) {
      failed.push(`${file}: no frontmatter`);
      continue;
    }
    let fm = match[1];
    const url = getField(fm, 'url');
    if (!url) {
      failed.push(`${file}: no url`);
      continue;
    }
    if (getField(fm, 'archiveUrl') && !refreshAll) continue;

    try {
      let archive = await latestCapture(url);
      let how = 'found';
      if (!archive) {
        archive = await requestCapture(url);
        how = 'captured';
      }
      if (!archive) {
        failed.push(`${file}: no snapshot and capture failed`);
        continue;
      }
      fm = setField(fm, 'archiveUrl', archive, 'url');
      fm = setField(fm, 'lastChecked', today, 'archiveUrl');
      await writeFile(path, text.replace(match[0], `---\n${fm}\n---\n`));
      updated++;
      console.log(`✓ ${file}  (${how})  ${archive}`);
    } catch (err) {
      failed.push(`${file}: ${(err as Error).message}`);
    }
    await sleep(1500); // be polite to archive.org
  }

  console.log(`\n${updated} updated, ${failed.length} failed`);
  for (const f of failed) console.log(`✗ ${f}`);
  if (failed.length) process.exitCode = 1;
}

await main();
