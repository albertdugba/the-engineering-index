import { useEffect, useRef, useState } from 'react';
import { Select } from '@base-ui/react/select';
import { Combobox } from '@base-ui/react/combobox';
import { Check, ChevronDown } from './icons';

// One filter on a list page (Type, Domain, Company...), built on Base UI. The <filter-bar> element
// still owns the state and does the filtering: this island tells it when the user picks a value
// (`filter:set`) and redraws when it reports the new state and counts (`filter:state`).
// The search dialog's <search-filters> element speaks the same two events.

export interface FilterSnapshot {
  state: Record<string, string>;
  facets: Record<string, Record<string, number>>;
}

interface Option {
  value: string;
  label: string;
}

interface Props {
  name: string;
  label: string;
  options: Option[];
}

type FilterBarElement = HTMLElement & { snapshot?: FilterSnapshot };

const HOST = 'filter-bar, search-filters';

function useFilterBar(name: string) {
  const ref = useRef<HTMLButtonElement>(null);
  const [snapshot, setSnapshot] = useState<FilterSnapshot | undefined>();
  // Inside a modal <dialog> the rest of the page is inert, so menus must open inside it.
  const [container, setContainer] = useState<HTMLElement | undefined>();

  useEffect(() => {
    setContainer(ref.current?.closest('dialog') ?? undefined);
    const bar = ref.current?.closest<FilterBarElement>(HOST);
    if (!bar) return;
    if (bar.snapshot) setSnapshot(bar.snapshot);
    const onState = (e: Event) => setSnapshot((e as CustomEvent<FilterSnapshot>).detail);
    bar.addEventListener('filter:state', onState);
    return () => bar.removeEventListener('filter:state', onState);
  }, []);

  const set = (value: string) =>
    ref.current?.closest(HOST)?.dispatchEvent(new CustomEvent('filter:set', { detail: { key: name, value } }));

  const counts = snapshot?.facets[name];
  return {
    ref,
    value: snapshot?.state[name] ?? '',
    /** How many results a value would give, or undefined before the first count. */
    count: (value: string) => (counts ? (counts[value] ?? 0) : undefined),
    set,
    container,
  };
}

const ALL: Option = { value: '', label: 'All' };

function Row({ option, count }: { option: Option; count?: number }) {
  return (
    <>
      <span className="truncate">{option.label}</span>
      {option.value !== '' && <span className="menu-count">{count ?? ''}</span>}
      <Check />
    </>
  );
}

export default function FilterSelect({ name, label, options }: Props) {
  const filter = useFilterBar(name);
  const current = options.find((o) => o.value === filter.value);
  const empty = (o: Option) => o.value !== '' && filter.count(o.value) === 0;

  const trigger = (
    <>
      <span className="text-muted">{label}</span>
      <span className="fb-value">{current?.label ?? 'All'}</span>
      <ChevronDown />
    </>
  );

  if (options.length > 10) {
    const items = [ALL, ...options];
    return (
      <Combobox.Root
        items={items}
        value={current ?? ALL}
        onValueChange={(o) => filter.set((o as Option | null)?.value ?? '')}
        isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
        itemToStringLabel={(o: Option) => o.label}
        autoHighlight
      >
        <Combobox.Trigger ref={filter.ref} className="fb-trigger" data-active={current ? '' : undefined}>
          {trigger}
        </Combobox.Trigger>
        <Combobox.Portal container={filter.container}>
          <Combobox.Positioner
            className="menu-positioner"
            align="start"
            sideOffset={6}
            positionMethod={filter.container ? 'fixed' : 'absolute'}
          >
            <Combobox.Popup className="menu" aria-label={`Filter by ${label.toLowerCase()}`}>
              <p className="menu-title">{label}</p>
              <Combobox.Input className="menu-search" placeholder={`Search ${label.toLowerCase()}`} />
              <Combobox.Empty className="menu-empty">No matches</Combobox.Empty>
              <Combobox.List className="menu-options">
                {(o: Option) => (
                  <Combobox.Item key={o.value} value={o} className="menu-item" data-empty={empty(o) ? '' : undefined}>
                    <Row option={o} count={filter.count(o.value)} />
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    );
  }

  const items = [{ value: null, label: 'All' }, ...options];
  return (
    <Select.Root
      items={items}
      value={filter.value || null}
      onValueChange={(v) => filter.set((v as string | null) ?? '')}
    >
      <Select.Trigger ref={filter.ref} className="fb-trigger" data-active={current ? '' : undefined}>
        {trigger}
      </Select.Trigger>
      <Select.Portal container={filter.container}>
        <Select.Positioner
          className="menu-positioner"
          align="start"
          sideOffset={6}
          positionMethod={filter.container ? 'fixed' : 'absolute'}
          alignItemWithTrigger={false}
        >
          <Select.Popup className="menu" aria-label={`Filter by ${label.toLowerCase()}`}>
            <p className="menu-title">{label}</p>
            <Select.List className="menu-options">
              {[ALL, ...options].map((o) => (
                <Select.Item
                  key={o.value}
                  value={o.value || null}
                  className="menu-item"
                  data-empty={empty(o) ? '' : undefined}
                >
                  <Select.ItemText className="truncate">{o.label}</Select.ItemText>
                  {o.value !== '' && <span className="menu-count">{filter.count(o.value) ?? ''}</span>}
                  <Check />
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
