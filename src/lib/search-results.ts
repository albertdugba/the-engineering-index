import { faviconPath, initials } from './company-mark';
import { escapeHtml, highlight } from './highlight';

export interface PagefindResult {
  url: string;
  excerpt: string;
  meta: Partial<Record<'title' | 'company' | 'date' | 'incident' | 'kind' | 'summary' | 'external', string>>;
}

export type SearchState = {
  title: string;
  text: string;
  action?: 'clear' | 'reload';
};

export const UNAVAILABLE: SearchState = {
  title: 'Search isn’t available here yet',
  text: 'Its index is generated when the site is built (npm run build, or npm run search:dev locally).',
};

export const STALE: SearchState = {
  title: 'Search was just updated',
  text: 'Reload the page to search the latest posts.',
  action: 'reload',
};

export const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

// Write-ups are the site's own summaries; the rest link out to the original on another blog.
export const typeLabel = (result: PagefindResult) => (result.meta.external ? 'Linked' : (result.meta.kind ?? ''));

// Pagefind's excerpt can show a blog post's hidden keyword list, so it's only used for write-ups.
export function preview(result: PagefindResult, query: string): string {
  if (result.meta.summary) return highlight(result.meta.summary, query);

  return result.meta.external ? '' : result.excerpt;
}

function companyMark(company: string, favicons: ReadonlySet<string>): string {
  const icon = faviconPath(company, favicons);

  if (icon) {
    return `<span aria-hidden="true" class="search-logo"><img src="${icon}" alt="" width="24" height="24" /></span>`;
  }

  return `<span aria-hidden="true" class="search-logo is-monogram font-mono text-[10px] font-semibold text-muted">${escapeHtml(initials(company))}</span>`;
}

// An incident is dated by when it happened, and its write-up often came out days later: label both.
function dateLabel(published?: string, incident?: string): string {
  if (incident && published && incident !== published) {
    return `<span>Incident ${escapeHtml(prettyDate(incident))} · Published ${escapeHtml(prettyDate(published))}</span>`;
  }
  const date = incident ?? published;
  return date ? `<span>${incident ? 'Incident ' : ''}${escapeHtml(prettyDate(date))}</span>` : '';
}

export function renderResult(result: PagefindResult, query: string, favicons: ReadonlySet<string>): string {
  const external = !!result.meta.external;
  const company = result.meta.company ?? '';
  const text = preview(result, query);

  const linkTarget = external ? ' target="_blank" rel="noopener"' : '';
  const arrow = external ? ' <span aria-hidden="true" class="text-sm font-normal text-muted">↗</span>' : '';
  const date = dateLabel(result.meta.date, result.meta.incident);

  return `<li>
      <a href="${escapeHtml(result.url)}"${linkTarget} class="search-row">
        ${companyMark(company, favicons)}
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-muted">
            <span class="font-medium text-ink">${escapeHtml(company)}</span>
            <span class="search-type${external ? '' : ' is-writeup'}">${escapeHtml(typeLabel(result))}</span>
            ${date}
          </span>
          <span class="mt-1 block text-[15px] leading-snug font-semibold">${escapeHtml(result.meta.title ?? result.url)}${arrow}</span>
          ${text ? `<span class="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">${text}</span>` : ''}
        </span>
      </a>
    </li>`;
}

export function noResults(query: string, filtered: boolean): SearchState {
  return {
    title: query ? `No results for “${query}”` : 'Nothing matches these filters',

    text: filtered
      ? 'Try fewer filters, or another topic or company.'
      : 'Check the spelling, or try a broader word like “outage”, “Postgres” or “AI”.',

    action: filtered ? 'clear' : undefined,
  };
}
