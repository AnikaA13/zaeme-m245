import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { Link, useLocation } from 'react-router';
import { CaptureActions } from '../capture/CaptureActions';
import { Glyph } from '../../components/ui/Glyph';
import { Fresh, StockRow } from './StockRow';
import { ProductIcon } from './ProductIcon';
import { activeScope, snapshot } from '../auth/session';
import { FlowError } from '../../lib/operations/protocol';
import {
  dateLabel,
  expiry,
  fromMillis,
  inventoryOptions,
  millis,
  quantity,
  showDate,
} from './domain';
import {
  matches,
  readInventory,
  readOwners,
  recent,
  sorted,
  type Item,
  type Scope,
} from './read';
import { invalidateInventory, useResource, useToday } from './resource';

export function Status({
  item,
  days,
  day,
}: {
  item: Item;
  days: number;
  day: string;
}) {
  const s = expiry(item.expiry_date, days, day);
  return (
    <span className={'expiry ' + s.kind}>
      {s.text}
      {item.expiry_date && (
        <>
          {' '}
          · {dateLabel(item.date_type)}{' '}
          <time dateTime={item.expiry_date}>{showDate(item.expiry_date)}</time>
        </>
      )}
    </span>
  );
}
export function ReadFailure({ again }: { again: () => void }) {
  return (
    <div>
      <p role="alert">Der aktuelle Stand konnte nicht geladen werden.</p>
      <button
        className="secondary"
        disabled={!navigator.onLine}
        onClick={again}
      >
        Erneut laden
      </button>
    </div>
  );
}
function groupItems(items: Item[], group: boolean) {
  const groups = new Map<string, Item[]>();
  for (const i of items) {
    const key = group
      ? JSON.stringify([
          i.barcode,
          i.name.trim().toLocaleLowerCase('de-CH'),
          i.category,
          i.location,
          i.unit,
          i.description ?? '',
          i.symbol,
        ])
      : i.id;
    const batch = groups.get(key) ?? [];
    batch.push(i);
    groups.set(key, batch);
  }
  return [...groups.values()];
}
const expandedGroups = new WeakMap<AbortSignal, Set<string>>();
function Rows({
  groups,
  inLocation = false,
  days,
  day,
  now,
}: {
  groups: Item[][];
  inLocation?: boolean;
  days: number;
  day: string;
  now: number;
}) {
  const [expanded] = useState(() => {
    const scope = activeScope().signal;
    const ids = expandedGroups.get(scope) ?? new Set<string>();
    expandedGroups.set(scope, ids);
    return ids;
  });
  const items = useMemo(() => groups.flat(), [groups]);
  const load = useCallback(
    async (s: Scope) => {
      try {
        return await readOwners(s, items);
      } catch (e) {
        if (e instanceof FlowError && e.code === 'STALE') {
          const updated = await readInventory(s);
          const fresh = updated.filter((i) =>
            items.some((old) => old.id === i.id),
          );
          await readOwners(s, fresh);
          invalidateInventory();
        }
        throw e;
      }
    },
    [items],
  );
  const key = items.map((i) => i.id + '-' + i.version).join(',');
  const owners = useResource(key, load);
  const row = (i: Item, exactDate = false) => (
    <StockRow
      key={i.id}
      item={i}
      owners={owners.data?.[i.id]}
      exactDate={exactDate}
      showLocation={!inLocation}
      day={day}
      days={days}
      now={now}
    />
  );
  return (
    <>
      <ul className="stock-list">
        {groups.map((batch) => {
          const first = batch[0];
          const change = batch.some((i) => recent(i, now) === 'Neu')
            ? 'Neu'
            : batch.some((i) => recent(i, now))
              ? 'Geändert'
              : '';
          return (
            <li key={first.id}>
              {batch.length === 1 ? (
                row(first)
              ) : (
                <details
                  className="batch"
                  open={expanded.has(first.id)}
                  onToggle={(e) => {
                    if (e.currentTarget.open) expanded.add(first.id);
                    else expanded.delete(first.id);
                  }}
                >
                  <summary>
                    <ProductIcon name={first.name} symbol={first.symbol} />
                    <span>
                      <strong>
                        {first.name}
                        {change && <Fresh kind={change} />}
                      </strong>
                      <small>
                        {quantity(
                          fromMillis(
                            batch.reduce(
                              (sum, i) => sum + millis(i.quantity),
                              0,
                            ),
                          ),
                          first.unit,
                        )}{' '}
                        {!inLocation &&
                          ' · ' + (first.location || 'Ohne Lagerort')}
                      </small>
                      <small>
                        {batch.length} Einträge ·{' '}
                        {expiry(first.expiry_date, days, day).text}
                      </small>
                      {batch.some((i) => i.reserved_quantity > 0) && (
                        <span className="reservation">
                          <Glyph name="bookmark" size={12} /> Mit Reservierung
                        </span>
                      )}
                    </span>
                    <Glyph name="down" size={16} />
                  </summary>
                  {batch.map((i) => row(i, true))}
                </details>
              )}
            </li>
          );
        })}
      </ul>
      {owners.error && <ReadFailure again={owners.again} />}
    </>
  );
}
const filterLabels = {
  all: 'Alle',
  urgent: 'Ablaufhinweise',
  soon: 'Bald ablaufend',
  overdue: 'Datum überschritten',
  reserved: 'Reserviert',
  recent: 'Neu oder geändert',
  missing: 'Ohne Ablaufdatum',
};
type Filter = keyof typeof filterLabels;
type Prefs = {
  query: string;
  filter: Filter;
  place: string;
  category: string;
  order: 'place' | 'date';
  limit: number;
  scroll: number;
};
const preferences = new WeakMap<AbortSignal, Prefs>();
export function InventoryList({
  overview,
  days,
}: {
  overview: boolean;
  days: number;
}) {
  const scope = activeScope(),
    location = useLocation();
  const home = snapshot().account?.home;
  const options = useMemo(() => inventoryOptions(home), [home]);
  const [prefs] = useState(() => {
    const p =
      preferences.get(scope.signal) ??
      ({
        query: '',
        filter: 'all',
        place: '',
        category: '',
        order: 'place',
        limit: 30,
        scroll: 0,
      } as Prefs);
    if (!overview && location.search && !preferences.has(scope.signal)) {
      if (location.search === '?ablauf') p.filter = 'urgent';
      if (location.search === '?ohne-datum') p.filter = 'missing';
    }
    preferences.set(scope.signal, p);
    return p;
  });
  const [view, setView] = useState({ ...prefs });
  const [open, setOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const day = useToday(),
    list = useResource(overview ? 'start' : 'list', readInventory);
  const all = useMemo(() => sorted(list.data ?? []), [list.data]);
  const warnings = useMemo(
    () => all.filter((i) => expiry(i.expiry_date, days, day).urgent),
    [all, day, days],
  );
  const overdue = warnings.filter((i) => i.expiry_date! < day).length,
    missing = all.filter((i) => !i.expiry_date).length;
  const found = useMemo(
    () =>
      overview
        ? warnings.slice(0, 3)
        : all.filter((i) => {
            if (
              !matches(i.name, view.query) ||
              (view.category && view.category !== i.category) ||
              (view.place && (i.location || 'Ohne Lagerort') !== view.place)
            )
              return false;
            const status = expiry(i.expiry_date, days, day);
            switch (view.filter) {
              case 'urgent':
                return status.urgent;
              case 'soon':
                return status.kind === 'today' || status.kind === 'soon';
              case 'overdue':
                return status.kind === 'overdue';
              case 'reserved':
                return i.reserved_quantity > 0;
              case 'recent':
                return !!recent(i, now);
              case 'missing':
                return !i.expiry_date;
              default:
                return true;
            }
          }),
    [all, warnings, day, days, overview, view, now],
  );
  const grouped = useMemo(
    () => groupItems(found, !overview),
    [found, overview],
  );
  const byPlace = !overview && view.order === 'place';
  const sections = useMemo(() => {
    if (!byPlace) return [{ place: '', groups: grouped.slice(0, view.limit) }];
    let remaining = view.limit;
    return [...options.locations, 'Ohne Lagerort']
      .map((place) => {
        const groups = grouped
          .filter((batch) => (batch[0].location || 'Ohne Lagerort') === place)
          .slice(0, remaining);
        remaining -= groups.length;
        return { place, groups };
      })
      .filter((section) => section.groups.length > 0);
  }, [grouped, byPlace, view.limit, options]);
  const loaded = !!list.data,
    [restore] = useState(prefs.scroll);
  useLayoutEffect(() => {
    if (!loaded || overview) return;
    window.scrollTo(0, restore);
    const id = location.state?.captureFocus;
    if (
      document.activeElement?.tagName === 'MAIN' &&
      (id === 'scan-add' || id === 'manual-add')
    )
      document.getElementById(id)?.focus({ preventScroll: true });
  }, [loaded, overview, restore, location.state]);
  useEffect(() => {
    if (!loaded || overview) return;
    const remember = () => {
      prefs.scroll = window.scrollY;
    };
    window.addEventListener('scroll', remember);
    return () => window.removeEventListener('scroll', remember);
  }, [loaded, overview, prefs]);
  function change(next: Partial<Prefs>) {
    Object.assign(prefs, { limit: 30, scroll: 0 }, next);
    setView({ ...prefs });
  }
  function destination(filter: Filter) {
    Object.assign(prefs, {
      query: '',
      filter,
      place: '',
      category: '',
      limit: 30,
      scroll: 0,
    });
  }
  const date = new Date(day + 'T12:00:00Z');
  const active = view.filter !== 'all' || !!view.place || !!view.category;
  const chips: [label: string, clear: Partial<Prefs>][] = [];
  if (view.query.trim())
    chips.push(['Suche: ' + view.query.trim(), { query: '' }]);
  if (view.filter !== 'all')
    chips.push(['Status: ' + filterLabels[view.filter], { filter: 'all' }]);
  if (view.place) chips.push(['Lagerort: ' + view.place, { place: '' }]);
  if (view.category)
    chips.push(['Kategorie: ' + view.category, { category: '' }]);
  const warningLink = (
    <Link
      className="context-action"
      to="/inventory?ablauf"
      onClick={() => destination('urgent')}
      aria-label="Alle Ablaufhinweise anzeigen"
    >
      Alle ansehen <Glyph name="next" size={15} />
    </Link>
  );
  return (
    <div className="review-screen">
      <div className="page-intro">
        {overview && (
          <p className="dateline">
            {date.toLocaleDateString('de-CH', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'Europe/Zurich',
            })}
          </p>
        )}
        <h1>
          {overview
            ? 'Hoi ' + (snapshot().account?.profile?.display_name ?? 'zusammen')
            : 'Vorrat'}
        </h1>
        {!overview && loaded && (
          <p>
            {all.length} {all.length === 1 ? 'Eintrag' : 'Einträge'} im Haushalt
          </p>
        )}
      </div>
      {!overview && (
        <div className="search-controls">
          <div className="search-box">
            <Glyph name="search" />
            <input
              type="search"
              aria-label="Produktname suchen"
              placeholder="Produkt suchen"
              value={view.query}
              onChange={(e) => change({ query: e.target.value })}
            />
            {view.query && (
              <button
                type="button"
                className="icon-action"
                aria-label="Suche leeren"
                onClick={() => change({ query: '' })}
              >
                <Glyph name="close" size={16} />
              </button>
            )}
          </div>
          <button
            type="button"
            className={'filter-toggle' + (active ? ' selected' : '')}
            aria-expanded={open}
            aria-controls="list-options"
            onClick={() => setOpen(!open)}
          >
            <Glyph name="filter" size={18} />
            Filter
          </button>
        </div>
      )}
      {!overview && chips.length > 0 && (
        <div className="active-filters" role="group" aria-label="Aktive Filter">
          {chips.map(([label, clear]) => (
            <button
              key={label}
              type="button"
              className="filter-chip"
              aria-label={label + ' entfernen'}
              onClick={() => change(clear)}
            >
              {label}
              <Glyph name="close" size={13} />
            </button>
          ))}
          <button
            type="button"
            className="context-action"
            onClick={() =>
              change({ query: '', filter: 'all', place: '', category: '' })
            }
          >
            Alle zurücksetzen
          </button>
          {loaded && (
            <p role="status">
              {found.length} von {all.length}{' '}
              {all.length === 1 ? 'Eintrag' : 'Einträgen'} angezeigt
            </p>
          )}
        </div>
      )}
      {!overview && open && (
        <div className="list-options" id="list-options">
          <label>
            Ansicht
            <select
              aria-label="Ansicht"
              value={view.order}
              onChange={(e) =>
                change({ order: e.target.value as Prefs['order'] })
              }
            >
              <option value="place">Nach Lagerort</option>
              <option value="date">Nach Haltbarkeitsdatum</option>
            </select>
          </label>
          <label>
            Status
            <select
              aria-label="Status"
              value={view.filter}
              onChange={(e) => change({ filter: e.target.value as Filter })}
            >
              {Object.entries(filterLabels).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lagerort
            <select
              aria-label="Lagerort"
              value={view.place}
              onChange={(e) => change({ place: e.target.value })}
            >
              <option value="">Alle Lagerorte</option>
              {[...options.locations, 'Ohne Lagerort'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Kategorie
            <select
              aria-label="Kategorie"
              value={view.category}
              onChange={(e) => change({ category: e.target.value })}
            >
              <option value="">Alle Kategorien</option>
              {options.categories.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {list.error ? (
        <ReadFailure again={list.again} />
      ) : !loaded ? (
        <p role="status">Vorrat wird geladen …</p>
      ) : (
        <>
          {overview && (
            <div className="overview-card">
              <div>
                <div className="hero-kicker">
                  <Glyph name="calendar" size={16} />
                  Haltbarkeit
                </div>
                <h2>
                  {warnings.length === 0
                    ? 'Alles im grünen Bereich'
                    : warnings.length === 1
                      ? '1 Lebensmittel prüfen'
                      : warnings.length + ' Lebensmittel prüfen'}
                </h2>
                <p>
                  {overdue > 0
                    ? overdue + ' mit überschrittenem Datum'
                    : warnings.length
                      ? days === 0
                        ? 'Heute fällig.'
                        : days === 1
                          ? 'Heute oder morgen fällig.'
                          : 'Heute oder in den nächsten ' +
                            days +
                            ' Tagen fällig.'
                      : 'Aktuell gibt es keine Ablaufhinweise.'}
                </p>
              </div>
              <span className="calendar-leaf" aria-hidden="true">
                <b>
                  {date
                    .toLocaleDateString('de-CH', { month: 'short' })
                    .replace('.', '')}
                </b>
                <strong>{date.getUTCDate()}</strong>
              </span>
            </div>
          )}
          <section>
            {(!byPlace || active) && (
              <div className="section-title">
                <h2>
                  {overview
                    ? 'Zuerst prüfen'
                    : view.filter === 'all'
                      ? 'Alle Lebensmittel'
                      : filterLabels[view.filter]}
                </h2>
                {overview ? (
                  warningLink
                ) : (
                  <span className="sort-note">
                    <Glyph name="calendar" size={14} />
                    {byPlace ? 'Nach Lagerort' : 'Nach Datum'}
                  </span>
                )}
              </div>
            )}
            {grouped.length ? (
              sections.map(({ place, groups }) => (
                <section
                  key={place}
                  className="storage-section"
                  aria-label={place || undefined}
                >
                  {byPlace && (
                    <div className="section-title">
                      <Glyph name="pin" size={18} />
                      <h2>{place}</h2>
                    </div>
                  )}
                  <Rows
                    now={now}
                    groups={groups}
                    inLocation={byPlace}
                    days={days}
                    day={day}
                  />
                </section>
              ))
            ) : (
              <p className="empty">
                {!all.length
                  ? 'Euer Vorrat ist noch leer.'
                  : overview
                    ? 'Zurzeit ist kein Lebensmittel fällig.'
                    : 'Keine passenden Lebensmittel gefunden.'}
              </p>
            )}
            {overview && missing > 0 && (
              <Link
                className="missing-date"
                to="/inventory?ohne-datum"
                onClick={() => destination('missing')}
              >
                <Glyph name="calendar" size={16} />
                {missing} Lebensmittel ohne Ablaufdatum
                <Glyph name="next" size={15} />
              </Link>
            )}
            {!overview && grouped.length > view.limit && (
              <button
                className="secondary"
                onClick={() => change({ limit: view.limit + 30 })}
              >
                Weitere Lebensmittel anzeigen
              </button>
            )}
          </section>
        </>
      )}
      {(overview || list.data?.length === 0) && (
        <section className="quick-capture">
          <h2>Lebensmittel hinzufügen</h2>
          <CaptureActions />
        </section>
      )}
    </div>
  );
}
