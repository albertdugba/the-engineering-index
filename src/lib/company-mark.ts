import { slugify } from './taxonomy';

export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const letters = words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2);

  return letters.toUpperCase();
}

export function faviconPath(name: string, favicons: ReadonlySet<string> | readonly string[]): string | undefined {
  const slug = slugify(name);
  const found = Array.isArray(favicons) ? favicons.includes(slug) : (favicons as ReadonlySet<string>).has(slug);

  return found ? `/favicons/${slug}.png` : undefined;
}
