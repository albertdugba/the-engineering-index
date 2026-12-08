import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import { slugify } from '../src/lib/taxonomy.ts';

const root = new URL('../', import.meta.url);
const OUT_DIR = new URL('public/favicons/', root);
const MANIFEST = new URL('src/data/favicons.json', root);
const refetch = process.argv.includes('--all');

async function fetchIcon(domain: string): Promise<Uint8Array | undefined> {
  const res = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) return undefined;
  return new Uint8Array(await res.arrayBuffer());
}

async function main() {
  const sites = parseYaml(await readFile(new URL('src/data/companies.yaml', root), 'utf8')) as Record<string, string>;
  await mkdir(OUT_DIR, { recursive: true });
  const existing = new Set((await readdir(OUT_DIR)).map((f) => f.replace(/\.png$/, '')));
  const failed: string[] = [];

  for (const [company, domain] of Object.entries(sites)) {
    const slug = slugify(company);
    if (existing.has(slug) && !refetch) continue;
    try {
      const icon = await fetchIcon(domain);
      if (!icon) {
        failed.push(`${company} (${domain}): no icon found`);
        continue;
      }
      await writeFile(new URL(`${slug}.png`, OUT_DIR), icon);
      existing.add(slug);
      console.log(`✓ ${company}  ${domain}`);
    } catch (err) {
      failed.push(`${company} (${domain}): ${(err as Error).message}`);
    }
  }

  const manifest = [...existing].filter((s) => Object.keys(sites).some((c) => slugify(c) === s)).sort();
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\n${manifest.length} companies have icons, ${failed.length} failed`);
  for (const f of failed) console.log(`✗ ${f}`);
}

await main();
