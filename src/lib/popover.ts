const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

interface Options {
  align?: 'start' | 'end';
  onOpen?: () => void;
  onClose?: () => void;
}

export function anchorMenu(
  anchor: HTMLElement | (() => HTMLElement),
  menu: HTMLElement,
  { align = 'start', onOpen, onClose }: Options = {},
) {
  const trigger = () => (typeof anchor === 'function' ? anchor() : anchor);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const items = () => [...menu.querySelectorAll<HTMLElement>('.menu-item')].filter((el) => !el.hidden);

  const place = () => {
    const r = trigger().getBoundingClientRect();
    const width = menu.offsetWidth;
    const left = align === 'end' ? r.right - width : r.left;
    menu.style.top = `${r.bottom + 6}px`;
    menu.style.left = `${Math.max(8, Math.min(left, innerWidth - width - 8))}px`;
  };

  const grow = () => {
    if (reduce.matches) return;
    const r = trigger().getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    const dx = Math.max(0, r.left - m.left);
    const right = Math.max(0, m.width - dx - r.width);
    const from = `inset(0px ${right}px ${m.height - r.height}px ${dx}px round ${r.height / 2}px)`;
    menu.animate(
      [
        { clipPath: from, opacity: 0.6 },
        { clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 },
      ],
      { duration: 380, easing: EASE },
    );
    menu
      .querySelector('.menu-body')
      ?.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], {
        duration: 260,
        delay: 90,
        easing: EASE,
        fill: 'backwards',
      });
  };

  const close = () => menu.hidePopover();

  menu.addEventListener('toggle', (e) => {
    const open = (e as ToggleEvent).newState === 'open';
    trigger().setAttribute('aria-expanded', String(open));
    if (open) {
      place();
      grow();
      addEventListener('scroll', close, { once: true, passive: true });
      addEventListener('resize', place);
      onOpen?.();
    } else {
      removeEventListener('scroll', close);
      removeEventListener('resize', place);
      onClose?.();
    }
  });

  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? Math.min(i + 1, list.length - 1) : i - 1;
    if (next < 0) menu.querySelector<HTMLInputElement>('input')?.focus();
    else list[next]?.focus();
  });

  return { items, close };
}
