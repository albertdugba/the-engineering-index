/**
 * Tiny helpers for the maintenance scripts that update entry frontmatter in place.
 * They edit single top-level `key: value` lines, so the rest of each file, including
 * comments, formatting and the body, stays exactly as written.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const ENTRIES_DIR = new URL('../src/content/entries/', import.meta.url).pathname;

/** Read a top-level scalar (good enough for our flat keys like url, archiveUrl, linkStatus). */
export function getField(frontmatter: string, key: string): string | undefined {
  const m = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  return m?.[1].trim().replace(/^["']|["']$/g, '');
}

/** Set a top-level key, or insert it right after the `after` key if it isn't there yet. */
export function setField(frontmatter: string, key: string, value: string, after: string): string {
  const line = `${key}: ${value}`;
  const existing = new RegExp(`^${key}:.*$`, 'm');
  if (existing.test(frontmatter)) return frontmatter.replace(existing, line);
  return frontmatter.replace(new RegExp(`^(${after}:.*)$`, 'm'), `$1\n${line}`);
}

export interface EntryFile {
  file: string;
  frontmatter: string;
  /** Write the file back with new frontmatter (only if it changed). Returns true if written. */
  save: (frontmatter: string) => Promise<boolean>;
}

export async function readEntryFiles(): Promise<EntryFile[]> {
  const files = (await readdir(ENTRIES_DIR)).filter((f) => /\.mdx?$/.test(f)).sort();
  const out: EntryFile[] = [];
  for (const file of files) {
    const path = join(ENTRIES_DIR, file);
    const text = await readFile(path, 'utf8');
    const match = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!match) throw new Error(`${file}: no frontmatter`);
    const original = match[1];
    out.push({
      file,
      frontmatter: original,
      save: async (fm) => {
        if (fm === original) return false;
        await writeFile(path, text.replace(match[0], `---\n${fm}\n---\n`));
        return true;
      },
    });
  }
  return out;
}

export const today = () => new Date().toISOString().slice(0, 10);
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
