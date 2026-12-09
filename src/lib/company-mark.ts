// A company's mark: its favicon when one was fetched (public/favicons/<slug>.png), else its initials.
// Shared by CompanyMark.astro (server) and the search results (built in the browser).

import { slugify } from './taxonomy';

/** Two letters: the first of each of the first two words, or the first two of a one-word name. */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

/** The favicon's path when the company has one in the fetched set. */
export function faviconPath(name: string, favicons: ReadonlySet<string> | readonly string[]): string | undefined {
  const slug = slugify(name);
  const has = Array.isArray(favicons) ? favicons.includes(slug) : (favicons as ReadonlySet<string>).has(slug);
  return has ? `/favicons/${slug}.png` : undefined;
}
