import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Glyph } from '../../components/ui/Glyph';
import { snapshot } from '../auth/session';
import { today } from '../inventory/domain';
import { Confirm } from '../../components/ui/Confirm';
import { quantity } from '../inventory/domain';
import { inventoryScope } from '../inventory/read';
import { useResource } from '../inventory/resource';
import { useWrite } from '../inventory/writes';
import { readShopping, type ShoppingItem } from './read';
import { ShoppingForm } from './ShoppingForm';

export function ShoppingPage({ editId }: { editId?: string }) {
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') === 'store' ? 'store' : 'manual';
  const [menu, setMenu] = useState<string | null>(null);
  const result = useResource('shopping', readShopping);
  const [removing, setRemoving] = useState<ShoppingItem | null>(null);
  const write = useWrite(),
    scope = inventoryScope();
  const context = { h: scope.household, g: scope.generation };
  if (result.error && (!editId || !result.data))
    return (
      <>
        <h1>Einkauf</h1>
        <p role="alert">Die Einkaufsliste konnte nicht geladen werden.</p>
        <button onClick={result.again}>Erneut laden</button>
      </>
    );
  if (!result.data)
    return (
      <>
        <h1>Einkauf</h1>
        <p role="status">
          {navigator.onLine
            ? 'Einkaufsliste wird geladen …'
            : 'Verbinde dich mit dem Netz, um die Einkaufsliste zu laden.'}
        </p>
      </>
    );
  const rows = result.data;
  if (editId) {
    const item = rows.find((row) => row.id === editId);
    return item ? (
      <>
        {result.error && (
          <>
            <p role="alert">
              Der aktuelle Eintrag konnte nicht geladen werden. Dein Entwurf
              bleibt erhalten.
            </p>
            <button onClick={result.again}>Erneut laden</button>
          </>
        )}
        <div className="action-screen" hidden={result.error}>
          <ShoppingForm key={editId} item={item} />
        </div>
      </>
    ) : (
      <>
        <h1>Eintrag nicht verfügbar</h1>
        <Link to="/shopping">Zum Einkauf</Link>
      </>
    );
  }
  const doneCount = rows.filter((row) => row.checked).length;
  const members = snapshot().account?.home?.household_members;
  return (
    <div className="review-screen shopping-screen">
      <div className="shopping-heading">
        <div className="page-intro">
          <h1>Einkaufsliste</h1>
          <p>
            {rows.length} {rows.length === 1 ? 'Eintrag' : 'Einträge'} im
            Haushalt
          </p>
        </div>
        <Link className="primary" to="/shopping/add">
          <Glyph name="plus" size={18} />
          Eintrag hinzufügen
        </Link>
      </div>
      {rows.length > 0 && (
        <div className="shop-progress">
          <span className="bag-mark">
            <Glyph name="bag" size={25} />
          </span>
          <div>
            <strong>
              {doneCount} von {rows.length} eingekauft
            </strong>
            <progress
              max={rows.length}
              value={doneCount}
              aria-label="Fortschritt beim Einkauf"
            />
          </div>
        </div>
      )}
      {rows.length > 0 && (
        <label className="shop-sort">
          Sortierung
          <select
            value={sort}
            onChange={(e) => {
              setMenu(null);
              setParams(e.target.value === 'store' ? { sort: 'store' } : {}, {
                replace: true,
              });
            }}
          >
            <option value="manual">Eigene Reihenfolge</option>
            <option value="store">Nach Supermarkt</option>
          </select>
        </label>
      )}
      {write.message && <p role="alert">{write.message}</p>}
      {[false, true].map((done) => {
        const items = rows.filter((row) => row.checked === done);
        if (sort === 'store')
          items.sort(
            (a, b) =>
              Number(!a.supermarket) - Number(!b.supermarket) ||
              (a.supermarket ?? '').localeCompare(
                b.supermarket ?? '',
                'de-CH',
                { sensitivity: 'base' },
              ),
          );
        const title = done ? 'Eingekauft' : 'Noch einkaufen';
        return (
          <section key={title} aria-label={title}>
            <div className="section-title">
              <h2>{title}</h2>
              <span className="count">{items.length}</span>
            </div>
            {items.length ? (
              <ul className="shopping-list">
                {items.map((item, index) => {
                  const args = { ...context, id: item.id, v: item.version };
                  const valid =
                    Number.isSafeInteger(item.version) && item.version > 0;
                  return (
                    <li key={item.id} className={done ? 'purchased' : ''}>
                      <label className="shopping-check">
                        <input
                          type="checkbox"
                          aria-label={item.name}
                          checked={item.checked}
                          disabled={
                            !valid || write.blocked('check_shopping', item.id)
                          }
                          onChange={(e) =>
                            void write.submit(
                              'check_shopping',
                              { ...args, checked: e.target.checked },
                              item.name,
                              done
                                ? 'Eintrag wieder geöffnet.'
                                : 'Als eingekauft markiert.',
                              () => {},
                            )
                          }
                        />
                        <span className="shopping-info">
                          <strong>{item.name}</strong>
                          {item.quantity !== null && item.unit && (
                            <span className="shopping-amount">
                              {quantity(item.quantity, item.unit)}
                            </span>
                          )}
                          <span className="shopping-store">
                            {item.supermarket || 'Unbekannt'}
                          </span>
                          <small>
                            {[
                              members?.find(
                                (m) => m.user_id === item.created_by,
                              )?.profiles?.display_name,
                              shoppingTime(item.created_at),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </span>
                      </label>
                      <button
                        type="button"
                        aria-expanded={menu === item.id}
                        aria-label={'Aktionen für ' + item.name}
                        className="icon-action"
                        onClick={() =>
                          setMenu(menu === item.id ? null : item.id)
                        }
                      >
                        <Glyph name="more" />
                      </button>
                      {menu === item.id && (
                        <div className="row-actions">
                          {sort === 'manual' &&
                            [-1, 1].map((offset) => {
                              const neighbour = items[index + offset];
                              if (!neighbour) return null;
                              const up = offset < 0;
                              return (
                                <button
                                  key={offset}
                                  className="secondary"
                                  type="button"
                                  disabled={
                                    !valid ||
                                    write.blocked('move_shopping', item.id)
                                  }
                                  onClick={() =>
                                    void write.submit(
                                      'move_shopping',
                                      { ...args, neighbour: neighbour.id, up },
                                      item.name,
                                      'Reihenfolge gespeichert.',
                                      () => setMenu(null),
                                    )
                                  }
                                >
                                  {up ? 'Nach oben' : 'Nach unten'}
                                </button>
                              );
                            })}
                          <Link
                            className="secondary"
                            aria-label={item.name + ' bearbeiten'}
                            onClick={() => setMenu(null)}
                            to={'/shopping/edit/' + item.id}
                          >
                            Bearbeiten
                          </Link>
                          <button
                            className="text-button"
                            aria-label={item.name + ' entfernen'}
                            disabled={
                              !valid ||
                              write.blocked('delete_shopping', item.id)
                            }
                            onClick={() => {
                              setMenu(null);
                              setRemoving(item);
                            }}
                          >
                            Entfernen
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p>
                {done
                  ? 'Noch keine erledigten Einträge.'
                  : 'Keine offenen Einkaufseinträge.'}
              </p>
            )}
          </section>
        );
      })}
      {removing &&
        (rows.some(
          (i) => i.id === removing.id && i.version === removing.version,
        ) ? (
          <Confirm
            title="Einkaufseintrag entfernen?"
            description={
              '«' + removing.name + '» aus der Einkaufsliste entfernen?'
            }
            action="Eintrag entfernen"
            cancel={() => setRemoving(null)}
            confirm={() => {
              setRemoving(null);
              void write.submit(
                'delete_shopping',
                { ...context, id: removing.id, v: removing.version },
                removing.name,
                'Einkaufseintrag entfernt.',
                () => {},
              );
            }}
          />
        ) : (
          <p role="alert">
            Der Eintrag hat sich geändert. Prüfe die Liste vor dem Entfernen.
          </p>
        ))}
    </div>
  );
}
function shoppingTime(value: string) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return '';
  const time = date.toLocaleTimeString('de-CH', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Zurich',
  });
  if (today(date) === today()) return 'Heute, ' + time;
  return (
    date.toLocaleDateString('de-CH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }) +
    ', ' +
    time
  );
}
