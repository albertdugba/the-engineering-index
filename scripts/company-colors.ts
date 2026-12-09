import { readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const dir = new URL('public/favicons/', root);

function hsl(r: number, g: number, b: number) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return { s, l };
}

async function brandColor(file: URL): Promise<string | undefined> {
  const { data, info } = await sharp(file.pathname)
    .resize(32, 32, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue;
    const { s, l } = hsl(r, g, b);
    if (s < 0.35 || l < 0.12 || l > 0.88) continue;
    const key = `${r >> 5},${g >> 5},${b >> 5}`;
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bucket.n++;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
  }
  const best = [...buckets.values()].sort((a, b) => b.n - a.n)[0];
  if (!best || best.n < 12) return undefined;
  const hex = (v: number) =>
    Math.round(v / best.n)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}

const colors: Record<string, string> = {};
for (const f of (await readdir(dir)).filter((f) => f.endsWith('.png')).sort()) {
  const color = await brandColor(new URL(f, dir));
  if (color) colors[f.replace(/\.png$/, '')] = color;
}
await writeFile(new URL('src/data/company-colors.json', root), `${JSON.stringify(colors, null, 2)}\n`);
console.log(`${Object.keys(colors).length} companies have a brand colour`);
