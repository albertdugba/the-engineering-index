// The site search dialog (components/layout/SearchDialog.astro): opens on the header button, ⌘K or
// "/", searches Pagefind's index as you type, and narrows results by four filters at once.
// The rows' markup and the empty-state wording live in lib/search-results.ts.

import { noResults, renderResult, STALE, UNAVAILABLE, type PagefindResult, type SearchState } from '../lib/search-results';

type Search = {
  results: { data: () => Promise<PagefindResult> }[];
  filters?: Record<string, Record<string, number>>;
};
type Pagefind = {
  options: (o: Record<string, unknown>) => Promise<void>;
  debouncedSearch: (q: string, opts?: unknown, ms?: number) => Promise<Search | null>;
  search: (q: string | null, opts?: unknown) => Promise<Search>;
  filters: () => Promise<Record<string, Record<string, number>>>;
};

const PAGE = 10;
// Every filter at once: the tabs set type, the chips topic, the two menus company and kind.
const FACETS = ['type', 'topic', 'company', 'kind'] as const;
type Facet = (typeof FACETS)[number];

// ---- Elements -------------------------------------------------------------------------------

const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]')!;
const $ = <T extends Element>(selector: string) => dialog.querySelector<T>(selector)!;
const $$ = <T extends Element>(selector: string) => [...dialog.querySelectorAll<T>(selector)];

const input = $<HTMLInputElement>('[data-search-input]');
const suggestions = $<HTMLElement>('[data-search-empty]');
const scroller = $<HTMLElement>('[data-search-scroll]');
const list = $<HTMLUListElement>('[data-search-results]');
const more = $<HTMLButtonElement>('[data-search-more]');
const tablist = $<HTMLElement>('[data-search-tabs]');
const tabs = $$<HTMLButtonElement>('[data-search-tabs] [role="tab"]');
const topicChips = $$<HTMLButtonElement>('[data-search-topics] [data-topic]');
// The row holding the Company and Type menus (React islands) and the topic chips.
const filterRow = $<HTMLElement & { snapshot?: unknown }>('search-filters');
const status = $<HTMLElement>('[data-search-status]');
const statusTitle = $<HTMLElement>('[data-state-title]');
const statusText = $<HTMLElement>('[data-state-text]');
const clearBtn = $<HTMLButtonElement>('[data-state-clear]');
const reloadBtn = $<HTMLButtonElement>('[data-state-reload]');

const favicons = new Set<string>(JSON.parse(dialog.dataset.favicons ?? '[]'));

// ---- State ----------------------------------------------------------------------------------

const filters: Record<Facet, string> = { type: '', topic: '', company: '', kind: '' };
/** Bumped by every search, so a slower earlier one never overwrites a later one. */
let seq = 0;
/** The latest search's results and how many of them are on screen. */
let page: { results: Search['results']; shown: number } | null = null;

/** The filters that are on, leaving out one when working out that filter's own counts. */
const active = (except?: Facet) =>
  Object.fromEntries(FACETS.filter((k) => k !== except && filters[k]).map((k) => [k, filters[k]]));

// ---- Pagefind -------------------------------------------------------------------------------

let pagefind: Pagefind | null | undefined;

/** Loads the index the first time search opens; null when there is none (astro dev, say). */
async function loadPagefind() {
  if (pagefind !== undefined) return pagefind;
  try {
    // Through Function so Vite leaves the import alone: /pagefind/ only exists after a build.
    const nativeImport = new Function('url', 'return import(url)') as (url: string) => Promise<unknown>;
    const pf = (await nativeImport(new URL('/pagefind/pagefind.js', location.origin).href)) as Pagefind;
    await pf.options({ excerptLength: 24 });
    await pf.filters();
    pagefind = pf;
  } catch {
    pagefind = null;
  }
  return pagefind;
}

// ---- Showing results ------------------------------------------------------------------------

/** Replaces the results with a message: nothing found, search unavailable, or an old index. */
function showState({ title, text, action }: SearchState) {
  statusTitle.textContent = title;
  statusText.textContent = text;
  clearBtn.hidden = action !== 'clear';
  reloadBtn.hidden = action !== 'reload';
  status.hidden = false;
  more.hidden = true;
}

/** Shows the suggestions panel again, as when the dialog first opens. */
function showSuggestions() {
  page = null;
  list.replaceChildren();
  more.hidden = true;
  status.hidden = true;
  setCounts(tabs, 'type', null);
  setCounts(topicChips, 'topic', null);
  publishMenus({});
  suggestions.hidden = false;
  scroller.hidden = true;
  tablist.hidden = true;
}

function showResultsArea() {
  suggestions.hidden = true;
  scroller.hidden = false;
  tablist.hidden = false;
}

async function showMore() {
  const current = page;
  if (!current) return;
  const settled = await Promise.allSettled(
    current.results.slice(current.shown, current.shown + PAGE).map((r) => r.data()),
  );
  if (page !== current) return;
  const loaded = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  // Results that fail to load mean the site was redeployed under an open page: its index is stale.
  if (settled.length && !loaded.length) return showState(STALE);
  list.insertAdjacentHTML('beforeend', loaded.map((r) => renderResult(r, input.value, favicons)).join(''));
  current.shown += settled.length;
  more.hidden = current.shown >= current.results.length;
}

/** Writes each tab's or chip's result count, and hides topic chips that would give nothing. */
function setCounts(els: HTMLElement[], key: 'type' | 'topic', totals: Record<string, number> | null) {
  const all = Object.values(totals ?? {}).reduce((a, b) => a + b, 0);
  for (const el of els) {
    const value = el.dataset[key] ?? '';
    const n = value ? (totals?.[value] ?? 0) : key === 'type' ? all : 0;
    const count = el.querySelector('[data-count]');
    if (count) count.textContent = n ? String(n) : '';
    if (key === 'topic' && value) el.hidden = totals !== null && n === 0 && value !== filters.topic;
  }
}

/** Tells the Company and Type menus what is picked and how many results each choice gives. */
function publishMenus(facets: Record<string, Record<string, number>>) {
  filterRow.snapshot = { state: { company: filters.company, kind: filters.kind }, facets };
  filterRow.dispatchEvent(new CustomEvent('filter:state', { detail: filterRow.snapshot }));
}

// ---- Searching ------------------------------------------------------------------------------

async function run(immediate = false) {
  const q = input.value.trim();
  const filtered = Object.keys(active()).length > 0;
  const mine = ++seq;
  if (!q && !filtered) return showSuggestions();
  showResultsArea();

  const pf = await loadPagefind();
  if (!pf) return showState(UNAVAILABLE);

  // With no words but a filter picked, list everything that matches, newest first.
  const term = q || null;
  const opts = { filters: active(), ...(q ? {} : { sort: { date: 'desc' } }) };
  const search = immediate || !q ? await pf.search(term, opts) : await pf.debouncedSearch(q, opts, 150);
  if (search === null || mine !== seq) return;

  // Each filter's counts ignore its own choice, so they say what picking another value would give.
  const counts = await Promise.all(
    FACETS.map(async (k) => {
      const others = active(k);
      if (!q && !Object.keys(others).length) return null;
      return (await pf.search(term, { filters: others })).filters?.[k] ?? {};
    }),
  );
  if (mine !== seq) return;
  const [byType, byTopic, byCompany, byKind] = counts;
  setCounts(tabs, 'type', byType);
  setCounts(topicChips, 'topic', byTopic);
  publishMenus({ ...(byCompany ? { company: byCompany } : {}), ...(byKind ? { kind: byKind } : {}) });

  list.replaceChildren();
  status.hidden = true;
  page = { results: search.results, shown: 0 };
  if (!search.results.length) showState(noResults(q, filtered));
  else await showMore();
  scroller.scrollTop = 0;
}

function setFilter(key: Facet, value: string) {
  filters[key] = value;
  for (const t of tabs) t.setAttribute('aria-selected', String((t.dataset.type ?? '') === filters.type));
  for (const c of topicChips) c.setAttribute('aria-pressed', String((c.dataset.topic ?? '') === filters.topic));
  void run(true);
}

// ---- Opening and closing --------------------------------------------------------------------

// Fade the filter row's right edge only while there is more to scroll to.
const updateFade = () =>
  filterRow.toggleAttribute('data-more', filterRow.scrollLeft + filterRow.clientWidth < filterRow.scrollWidth - 2);
filterRow.addEventListener('scroll', updateFade, { passive: true });
new ResizeObserver(updateFade).observe(filterRow);

function open() {
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  updateFade();
  void loadPagefind();
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
for (const k of document.querySelectorAll('[data-search-shortcut]')) k.textContent = isMac ? '⌘K' : 'Ctrl K';

document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', open));
$('[data-search-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close(); // The backdrop.
});
document.addEventListener('keydown', (e) => {
  const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
    e.preventDefault();
    open();
  }
});
// Esc closes an open menu first, not the whole dialog.
dialog.addEventListener('cancel', (e) => {
  if (dialog.querySelector('.menu[data-open]')) e.preventDefault();
});

// ---- Input and filters ----------------------------------------------------------------------

input.addEventListener('input', () => {
  if (dialog.open) void run();
});

input.addEventListener('keydown', (e) => {
  // Esc in a search field clears it first, which would swap the results for the long suggestions
  // panel while the dialog fades out. Close straight away instead, leaving the results as they were.
  if (e.key === 'Escape' && !e.isComposing) {
    e.preventDefault();
    dialog.close();
  }
});

for (const b of $$<HTMLButtonElement>('[data-suggest]')) {
  b.addEventListener('click', () => {
    input.value = b.dataset.suggest!;
    input.focus();
    void run(true);
  });
}

for (const t of tabs) {
  t.addEventListener('click', () => {
    setFilter('type', t.dataset.type ?? '');
    input.focus();
  });
}

for (const c of topicChips) {
  c.addEventListener('click', () => {
    const topic = c.dataset.topic ?? '';
    setFilter('topic', filters.topic === topic ? '' : topic);
    c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

// The Company and Type menus.
filterRow.addEventListener('filter:set', (e) => {
  const { key, value } = (e as CustomEvent<{ key: Facet; value: string }>).detail;
  filters[key] = value;
  void run(true);
});

more.addEventListener('click', () => void showMore());
reloadBtn.addEventListener('click', () => location.reload());
clearBtn.addEventListener('click', () => {
  for (const k of FACETS) filters[k] = '';
  setFilter('type', ''); // Redraws the tabs and chips, and searches again.
  input.focus();
});

// ---- Keyboard through the results -----------------------------------------------------------

dialog.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).closest('.menu')) return;
  const links = [...list.querySelectorAll<HTMLAnchorElement>('a')];
  const i = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    links[Math.min(i + 1, links.length - 1)]?.focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (i <= 0) input.focus();
    else links[i - 1].focus();
  } else if (e.key === 'Enter' && document.activeElement === input && links[0]) {
    e.preventDefault();
    links[0].click();
  }
});
