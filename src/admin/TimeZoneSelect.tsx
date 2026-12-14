import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '../components/ui/Icon';

let cached: string[] | null = null;

/** Every IANA time zone the browser knows (Intl.supportedValuesOf). */
export function allTimeZones(): string[] {
  if (cached) return cached;
  let list: string[] = [];
  try {
    list = Intl.supportedValuesOf('timeZone');
  } catch {
    list = [];
  }
  if (!list.includes('UTC')) list = [...list, 'UTC'];
  cached = list;
  return list;
}

const pretty = (tz: string) => tz.replace(/_/g, ' ');

/** A searchable list (combobox) of IANA time zones. Only names from the list can be chosen. */
export function TimeZoneSelect({
  id,
  value,
  invalid,
  describedBy,
  onChange,
}: {
  id: string;
  value: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (tz: string) => void;
}) {
  const zones = allTimeZones();
  const listId = useId();
  const [text, setText] = useState(pretty(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => setText(pretty(value)), [value]);

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase().replace(/[\s_]+/g, ' ');
    if (!q || pretty(value).toLowerCase() === q) return zones.slice(0, 200);
    return zones.filter((z) => pretty(z).toLowerCase().includes(q)).slice(0, 200);
  }, [text, zones, value]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (tz: string) => {
    onChange(tz);
    setText(pretty(tz));
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(Math.max(0, matches.indexOf(value)));
      } else setActive((a) => Math.min(matches.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      if (open && matches[active]) {
        e.preventDefault();
        choose(matches[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setText(pretty(value));
      }
    }
  };

  return (
    <div className="combo">
      <div className="combo-input">
        <Icon name="search" size={18} />
        <input
          id={id}
          className="input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search, for example Dhaka or London"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() =>
            window.setTimeout(() => {
              setOpen(false);
              setText(pretty(value));
            }, 120)
          }
          onKeyDown={onKey}
        />
      </div>
      {open ? (
        <ul className="combo-list" id={listId} role="listbox" ref={listRef} aria-label="Time zones">
          {matches.length === 0 ? (
            <li className="combo-empty" role="option" aria-selected={false} aria-disabled="true">
              No time zone matches. Try a city name.
            </li>
          ) : (
            matches.map((tz, i) => (
              <li
                key={tz}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={tz === value}
                data-active={i === active || undefined}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(tz);
                }}
                onMouseEnter={() => setActive(i)}
              >
                {pretty(tz)}
                {tz === value ? <Icon name="check" size={16} /> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
