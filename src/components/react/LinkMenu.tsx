import { Menu } from '@base-ui/react/menu';
import { Check, ChevronDown } from './icons';

// A dropdown of links (feed Topic and Type, the header's Topics), built on Base UI Menu.

interface Link {
  href: string;
  label: string;
  count?: number;
  current?: boolean;
}

interface Props {
  title: string;
  links: Link[];
  /** "pill": a filter pill with the current value. "nav": a header nav item. */
  variant?: 'pill' | 'nav';
  /** Text before the value on a pill trigger. */
  label?: string;
  active?: boolean;
  columns?: 1 | 2;
  width?: string;
}

const fmt = (n: number) => n.toLocaleString('en-GB');

export default function LinkMenu({ title, links, variant = 'pill', label, active, columns = 1, width }: Props) {
  const current = links.find((l) => l.current);
  return (
    <Menu.Root modal={false}>
      {variant === 'pill' ? (
        <Menu.Trigger className="fb-trigger" data-active={active ? '' : undefined}>
          <span className="text-muted">{label ?? title}</span>
          <span className="fb-value">{current?.label ?? 'All'}</span>
          <ChevronDown />
        </Menu.Trigger>
      ) : (
        <Menu.Trigger className="nav-link" data-current={active ? '' : undefined}>
          {title}
          <ChevronDown />
        </Menu.Trigger>
      )}
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" align="start" sideOffset={6} collisionPadding={8}>
          <Menu.Popup className="menu" style={width ? { width } : undefined}>
            <p className="menu-title">{title}</p>
            <div className={columns === 2 ? 'menu-options grid grid-cols-2' : 'menu-options'}>
              {links.map((l) => (
                <Menu.LinkItem
                  key={l.href}
                  href={l.href}
                  className="menu-item"
                  aria-current={l.current ? 'page' : undefined}
                >
                  <span className="truncate">{l.label}</span>
                  {l.count !== undefined && <span className="menu-count">{fmt(l.count)}</span>}
                  {variant === 'pill' && <Check />}
                </Menu.LinkItem>
              ))}
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
