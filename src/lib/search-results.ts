// What the search dialog shows for a Pagefind result: the row's HTML and the empty-state wording.
// Kept apart from the dialog's DOM code so it can be tested.

import { faviconPath, initials } from './company-mark';
import { escapeHtml as escape, highlight } from './highlight';

/** A loaded Pagefind result, with the meta our build writes (scripts/build-search.ts). */
export interface PagefindResult {
  url: string;
  /** Pagefind's own excerpt: HTML, with matches already in <mark>. */
  excerpt: string;
  meta: Partial<Record<'title' | 'company' | 'date' | 'kind' | 'summary' | 'external', string>>;
}

export const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const typeLabel = (r: PagefindResult) => (r.meta.external ? 'Blog post' : (r.meta.kind ?? ''));

/**
 * The post's own summary with the searched words marked. Pagefind's excerpt is used only for a
 * write-up with no summary: for a blog post it could show the hidden keyword list it was matched on,
 * so one with no summary gets no preview.
 */
export function preview(r: PagefindResult, query: string): string {
  if (!r.meta.summary) return r.meta.external ? '' : r.excerpt;
  return highlight(r.meta.summary, query);
}

function mark(company: string, favicons: ReadonlySet<string>): string {
  const icon = faviconPath(company, favicons);
  if (icon) return `<span aria-hidden="true" class="search-logo"><img src="${icon}" alt="" width="24" height="24" /></span>`;
  return `<span aria-hidden="true" class="search-logo is-monogram font-mono text-[10px] font-semibold text-muted">${escape(initials(company))}</span>`;
}

/** One result row. Blog posts open the original in a new tab; write-ups stay on the site. */
export function renderResult(r: PagefindResult, query: string, favicons: ReadonlySet<string>): string {
  const external = !!r.meta.external;
  const company = r.meta.company ?? '';
  const text = preview(r, query);
  return `<li>
      <a href="${escape(r.url)}"${external ? ' target="_blank" rel="noopener"' : ''} class="search-row">
        ${mark(company, favicons)}
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-muted">
            <span class="font-medium text-ink">${escape(company)}</span>
            <span class="search-type${external ? '' : ' is-writeup'}">${escape(typeLabel(r))}</span>
            ${r.meta.date ? `<span>${escape(prettyDate(r.meta.date))}</span>` : ''}
          </span>
          <span class="mt-1 block text-[15px] leading-snug font-semibold">${escape(r.meta.title ?? r.url)}${external ? ' <span aria-hidden="true" class="text-sm font-normal text-muted">↗</span>' : ''}</span>
          ${text ? `<span class="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">${text}</span>` : ''}
        </span>
      </a>
    </li>`;
}

export type SearchState = { title: string; text: string; action?: 'clear' | 'reload' };

/** What to say when a search finds nothing: with filters on, offer to clear them. */
export function noResults(query: string, filtered: boolean): SearchState {
  return {
    title: query ? `No results for “${query}”` : 'Nothing matches these filters',
    text: filtered
      ? 'Try fewer filters, or another topic or company.'
      : 'Check the spelling, or try a broader word like “outage”, “Postgres” or “AI”.',
    action: filtered ? 'clear' : undefined,
  };
}

export const UNAVAILABLE: SearchState = {
  title: 'Search isn’t available here yet',
  text: 'Its index is generated when the site is built (npm run build, or npm run search:dev locally).',
};

/** Results that fail to load mean the site was redeployed under an open page: its index is stale. */
export const STALE: SearchState = {
  title: 'Search was just updated',
  text: 'Reload the page to search the latest posts.',
  action: 'reload',
};
