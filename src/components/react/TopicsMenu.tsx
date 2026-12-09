import { Menu } from '@base-ui/react/menu';
import { ChevronDown } from './icons';

// The header's Topics menu: every topic at once, grouped under short headings in three columns
// (one or two on narrow screens), each with its colour dot and post count. Built on Base UI Menu.

export interface TopicLink {
  key: string;
  href: string;
  label: string;
  count: number;
  current: boolean;
}

interface Props {
  /** Columns of groups, as DOMAIN_GROUPS in lib/taxonomy.ts lays them out. */
  columns: { title: string; links: TopicLink[] }[][];
  active?: boolean;
}

const fmt = (n: number) => n.toLocaleString('en-GB');

export default function TopicsMenu({ columns, active }: Props) {
  const total = columns.flat().reduce((n, g) => n + g.links.length, 0);
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="nav-link" data-current={active ? '' : undefined}>
        Topics
        <ChevronDown />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" align="start" sideOffset={8} collisionPadding={8}>
          <Menu.Popup className="menu topics-menu">
            <div className="topics-head">
              <p className="menu-title p-0">Topics</p>
              <span className="text-xs text-muted">{total} topics</span>
            </div>
            <div className="topics-cols">
              {columns.map((groups) => (
                <div key={groups.map((g) => g.title).join()} className="topics-col">
                  {groups.map((g) => (
                    <Menu.Group key={g.title} className="topics-group">
                      <Menu.GroupLabel className="topics-label">{g.title}</Menu.GroupLabel>
                      {g.links.map((l) => (
                        <Menu.LinkItem
                          key={l.href}
                          href={l.href}
                          className="topics-item"
                          aria-current={l.current ? 'page' : undefined}
                        >
                          <span aria-hidden="true" className="topic-dot" data-domain={l.key} />
                          <span className="truncate">{l.label}</span>
                          <span className="menu-count">{fmt(l.count)}</span>
                        </Menu.LinkItem>
                      ))}
                    </Menu.Group>
                  ))}
                </div>
              ))}
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
