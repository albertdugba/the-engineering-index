import {
  noResults,
  renderResult,
  STALE,
  UNAVAILABLE,
  type PagefindResult,
  type SearchState,
} from '../lib/search-results';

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

const PAGE_SIZE = 10;

const FACETS = ['type', 'topic', 'company', 'kind'] as const;

type Facet = (typeof FACETS)[number];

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
const filterRow = $<HTMLElement & { snapshot?: unknown }>('search-filters');

const status = $<HTMLElement>('[data-search-status]');
const statusTitle = $<HTMLElement>('[data-state-title]');
const statusText = $<HTMLElement>('[data-state-text]');
const clearButton = $<HTMLButtonElement>('[data-state-clear]');
const reloadButton = $<HTMLButtonElement>('[data-state-reload]');

const favicons = new Set<string>(JSON.parse(dialog.dataset.favicons ?? '[]'));

const filters: Record<Facet, string> = { type: '', topic: '', company: '', kind: '' };

// Bumped by every search, so a slower earlier one never overwrites a later one.
let searchId = 0;

let page: { results: Search['results']; shown: number } | null = null;

let pagefind: Pagefind | null | undefined;

const activeFilters = (except?: Facet) =>
  Object.fromEntries(FACETS.filter((key) => key !== except && filters[key]).map((key) => [key, filters[key]]));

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

function showState({ title, text, action }: SearchState) {
  statusTitle.textContent = title;
  statusText.textContent = text;

  clearButton.hidden = action !== 'clear';
  reloadButton.hidden = action !== 'reload';

  status.hidden = false;
  more.hidden = true;
}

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

  const batch = current.results.slice(current.shown, current.shown + PAGE_SIZE);
  const settled = await Promise.allSettled(batch.map((result) => result.data()));
  if (page !== current) return;

  const loaded = settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));

  // Results that fail to load mean the site was redeployed under an open page: its index is stale.
  if (settled.length && !loaded.length) return showState(STALE);

  const rows = loaded.map((result) => renderResult(result, input.value, favicons));
  list.insertAdjacentHTML('beforeend', rows.join(''));

  current.shown += settled.length;
  more.hidden = current.shown >= current.results.length;
}

function setCounts(elements: HTMLElement[], key: 'type' | 'topic', totals: Record<string, number> | null) {
  const all = Object.values(totals ?? {}).reduce((sum, n) => sum + n, 0);

  for (const element of elements) {
    const value = element.dataset[key] ?? '';
    const n = value ? (totals?.[value] ?? 0) : key === 'type' ? all : 0;

    const count = element.querySelector('[data-count]');
    if (count) count.textContent = n ? String(n) : '';

    if (key === 'topic' && value) {
      element.hidden = totals !== null && n === 0 && value !== filters.topic;
    }
  }
}

function publishMenus(facets: Record<string, Record<string, number>>) {
  filterRow.snapshot = { state: { company: filters.company, kind: filters.kind }, facets };
  filterRow.dispatchEvent(new CustomEvent('filter:state', { detail: filterRow.snapshot }));
}

async function run(immediate = false) {
  const query = input.value.trim();
  const filtered = Object.keys(activeFilters()).length > 0;
  const id = ++searchId;

  if (!query && !filtered) return showSuggestions();

  showResultsArea();

  const pf = await loadPagefind();
  if (!pf) return showState(UNAVAILABLE);

  // With no words but a filter picked, list everything that matches, newest first.
  const term = query || null;
  const options = { filters: activeFilters(), ...(query ? {} : { sort: { date: 'desc' } }) };

  const search = immediate || !query ? await pf.search(term, options) : await pf.debouncedSearch(query, options, 150);
  if (search === null || id !== searchId) return;

  // Each filter's counts ignore its own choice, so they say what picking another value would give.
  const counts = await Promise.all(
    FACETS.map(async (key) => {
      const others = activeFilters(key);
      if (!query && !Object.keys(others).length) return null;

      return (await pf.search(term, { filters: others })).filters?.[key] ?? {};
    }),
  );
  if (id !== searchId) return;

  const [byType, byTopic, byCompany, byKind] = counts;

  setCounts(tabs, 'type', byType);
  setCounts(topicChips, 'topic', byTopic);
  publishMenus({ ...(byCompany ? { company: byCompany } : {}), ...(byKind ? { kind: byKind } : {}) });

  list.replaceChildren();
  status.hidden = true;
  page = { results: search.results, shown: 0 };

  if (search.results.length) await showMore();
  else showState(noResults(query, filtered));

  scroller.scrollTop = 0;
}

function setFilter(key: Facet, value: string) {
  filters[key] = value;

  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String((tab.dataset.type ?? '') === filters.type));
  }

  for (const chip of topicChips) {
    chip.setAttribute('aria-pressed', String((chip.dataset.topic ?? '') === filters.topic));
  }

  void run(true);
}

const updateFade = () => {
  const hasMore = filterRow.scrollLeft + filterRow.clientWidth < filterRow.scrollWidth - 2;
  filterRow.toggleAttribute('data-more', hasMore);
};

function open() {
  if (dialog.open) return;

  dialog.showModal();
  input.select();
  updateFade();

  void loadPagefind();
}

filterRow.addEventListener('scroll', updateFade, { passive: true });

new ResizeObserver(updateFade).observe(filterRow);

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

for (const key of document.querySelectorAll('[data-search-shortcut]')) {
  key.textContent = isMac ? '⌘K' : 'Ctrl K';
}

for (const button of document.querySelectorAll('[data-search-open]')) {
  button.addEventListener('click', open);
}

$('[data-search-close]').addEventListener('click', () => dialog.close());

// Close on a click on the backdrop, but only one that started there too: an open filter menu
// covers the dialog with its own backdrop, which disappears on press, so a press on it followed
// by a release on another control is reported as a click on the dialog itself.
let pressedOnBackdrop = false;
dialog.addEventListener('pointerdown', (event) => {
  pressedOnBackdrop = event.target === dialog;
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog && pressedOnBackdrop) dialog.close();
});

document.addEventListener('keydown', (event) => {
  const typing = (event.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
  const shortcut = event.key === 'k' && (event.metaKey || event.ctrlKey);

  if (shortcut || (event.key === '/' && !typing)) {
    event.preventDefault();
    open();
  }
});

// Esc closes an open menu first, not the whole dialog.
dialog.addEventListener('cancel', (event) => {
  if (dialog.querySelector('.menu[data-open]')) event.preventDefault();
});

input.addEventListener('input', () => {
  if (dialog.open) void run();
});

input.addEventListener('keydown', (event) => {
  // Esc in a search field clears it first, which would swap the results for the long suggestions
  // panel while the dialog fades out. Close straight away instead, leaving the results as they were.
  if (event.key === 'Escape' && !event.isComposing) {
    event.preventDefault();
    dialog.close();
  }
});

for (const button of $$<HTMLButtonElement>('[data-suggest]')) {
  button.addEventListener('click', () => {
    input.value = button.dataset.suggest!;
    input.focus();
    void run(true);
  });
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    setFilter('type', tab.dataset.type ?? '');
    input.focus();
  });
}

for (const chip of topicChips) {
  chip.addEventListener('click', () => {
    const topic = chip.dataset.topic ?? '';

    setFilter('topic', filters.topic === topic ? '' : topic);
    chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

filterRow.addEventListener('filter:set', (event) => {
  const { key, value } = (event as CustomEvent<{ key: Facet; value: string }>).detail;

  filters[key] = value;
  void run(true);
});

more.addEventListener('click', () => void showMore());

reloadButton.addEventListener('click', () => location.reload());

clearButton.addEventListener('click', () => {
  for (const key of FACETS) filters[key] = '';

  setFilter('type', '');
  input.focus();
});

dialog.addEventListener('keydown', (event) => {
  if ((event.target as HTMLElement).closest('.menu')) return;

  const links = [...list.querySelectorAll<HTMLAnchorElement>('a')];
  const index = links.indexOf(document.activeElement as HTMLAnchorElement);

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    links[Math.min(index + 1, links.length - 1)]?.focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();

    if (index <= 0) input.focus();
    else links[index - 1].focus();
  } else if (event.key === 'Enter' && document.activeElement === input && links[0]) {
    event.preventDefault();
    links[0].click();
  }
});
