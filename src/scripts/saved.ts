// The reading list: posts a reader saves are kept in their own browser (localStorage), so there is
// nothing to sign up for and nothing leaves the device. Every save button and the header count
// stay in step, across tabs too.

export interface SavedItem {
  href: string;
  external: boolean;
  title: string;
  company: string;
  /** ISO date the post was published. */
  date: string;
  kind: string;
  excerpt?: string;
  savedAt: string;
}

const KEY = 'saved-posts';
const EVENT = 'saved:change';

export function getSaved(): SavedItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: SavedItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked (private mode on some browsers): the button just won't stick.
  }
  document.dispatchEvent(new CustomEvent(EVENT));
}


export function toggleSaved(item: Omit<SavedItem, 'savedAt'>): boolean {
  const list = getSaved();
  const i = list.findIndex((s) => s.href === item.href);
  if (i >= 0) list.splice(i, 1);
  else list.unshift({ ...item, savedAt: new Date().toISOString() });
  write(list);
  return i < 0;
}

export function removeSaved(href: string) {
  write(getSaved().filter((i) => i.href !== href));
}

export function onSavedChange(fn: () => void) {
  document.addEventListener(EVENT, fn);
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) fn();
  });
}

function sync() {
  const hrefs = new Set(getSaved().map((i) => i.href));
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-save]')) {
    const on = hrefs.has(b.dataset.save!);
    b.setAttribute('aria-pressed', String(on));
    const label = b.querySelector('[data-save-label]');
    if (label) label.textContent = on ? 'Saved' : 'Save';
  }
  const n = hrefs.size;
  for (const c of document.querySelectorAll<HTMLElement>('[data-saved-count]')) {
    const before = Number(c.textContent) || 0;
    c.textContent = n ? String(n) : '';
    c.hidden = n === 0;
    // A short pop when a post is added, so saving from a card visibly lands somewhere.
    if (n > before && 'ready' in c.dataset) {
      c.classList.remove('is-bump');
      void c.offsetWidth;
      c.classList.add('is-bump');
    }
    c.dataset.ready = '';
  }
  for (const a of document.querySelectorAll<HTMLElement>('[data-saved-link]')) {
    a.toggleAttribute('data-has-saved', n > 0);
    a.setAttribute('aria-label', n ? `Saved posts (${n})` : 'Saved posts');
  }
}

export function initSaveButtons() {
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-save]');
    if (!b) return;
    e.preventDefault();
    toggleSaved(JSON.parse(b.dataset.saveItem!));
  });
  onSavedChange(sync);
  sync();
}
