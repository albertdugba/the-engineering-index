import { mkdir, readdir, writeFile, unlink } from 'node:fs/promises';
import { getField, readEntryFiles, sleep } from './frontmatter.ts';

const OUT_DIR = new URL('../src/assets/covers/', import.meta.url);
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const refetch = process.argv.includes('--all');
const SKIP = new Set([
  'google-ai-code-migrations-2025',
  'segment-goodbye-microservices-2018',
  'sentry-transaction-id-wraparound-2015',
  'instapaper-outage-2017',
  'github-write-outages-october-2026',
  'heroku-june-10-outage-2025',
  // githubstatus.com only declares GitHub's 120px logo.
  'github-august-17-outage-2026',
  'github-pr-search-index-2026',
  // The source is The Register's article, whose preview is a licensed stock photo, not Microsoft's.
  'microsoft-365-outlook-outage-2026',
]);
const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

function previewImage(html: string, pageUrl: string): string | undefined {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase();
    if (key !== 'og:image' && key !== 'og:image:url' && key !== 'og:image:secure_url' && key !== 'twitter:image')
      continue;
    const content = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
    if (content) return new URL(content.replace(/&amp;/g, '&'), pageUrl).toString();
  }
  return undefined;
}

async function get(url: string) {
  return fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30_000) });
}

async function findImage(pageUrl: string): Promise<string | undefined> {
  const res = await get(pageUrl);
  if (!res.ok) return undefined;
  return previewImage(await res.text(), res.url);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const have = new Map((await readdir(OUT_DIR)).map((f) => [f.replace(/\.\w+$/, ''), f]));
  const failed: string[] = [];
  let saved = 0;

  for (const entry of await readEntryFiles()) {
    const id = entry.file.replace(/\.mdx?$/, '');
    if ((have.has(id) && !refetch) || SKIP.has(id)) continue;
    const url = getField(entry.frontmatter, 'url')!;
    const archive = getField(entry.frontmatter, 'archiveUrl');
    try {
      let image = await findImage(url).catch(() => undefined);
      let via = 'original';
      if (!image && archive) {
        image = await findImage(archive).catch(() => undefined);
        via = 'archive';
      }
      if (!image) {
        failed.push(`${id}: no preview image declared`);
        continue;
      }
      const res = await get(image);
      const type = res.headers.get('content-type')?.split(';')[0].trim() ?? '';
      if (!res.ok || !EXT[type]) {
        failed.push(`${id}: image ${res.status} ${type}`);
        continue;
      }
      if (have.has(id)) await unlink(new URL(have.get(id)!, OUT_DIR));
      await writeFile(new URL(`${id}.${EXT[type]}`, OUT_DIR), new Uint8Array(await res.arrayBuffer()));
      saved++;
      console.log(`✓ ${id}  (${via})  ${image}`);
    } catch (err) {
      failed.push(`${id}: ${(err as Error).message}`);
    }
    await sleep(500);
  }

  console.log(`\n${saved} saved, ${failed.length} without a cover`);
  for (const f of failed) console.log(`✗ ${f}`);
}

await main();
