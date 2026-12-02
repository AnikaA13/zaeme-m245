import { useRef, useState } from 'react';
import { Form, useAction } from '../../components/ui/Forms';
import { Glyph } from '../../components/ui/Glyph';
import { mutate } from '../../lib/operations/rpc';
import { announce } from '../auth/session';
import { categories, locations } from '../inventory/domain';
import type { Account } from './load';

type Kind = 'name' | 'location' | 'category';
const labels = {
  name: {
    title: 'Haushaltsname',
    field: 'Haushaltsname',
    save: 'Namen speichern',
  },
  location: {
    title: 'Lagerorte',
    field: 'Neuer Lagerort',
    save: 'Lagerort hinzufügen',
  },
  category: {
    title: 'Kategorien',
    field: 'Neue Kategorie',
    save: 'Kategorie hinzufügen',
  },
};

export function HouseholdOptions({
  home,
  owner,
}: {
  home: NonNullable<Account['home']>;
  owner: boolean;
}) {
  const [open, setOpen] = useState<Kind | null>(null);
  const [text, setText] = useState('');
  const [original, setOriginal] = useState('');
  const nameToggle = useRef<HTMLButtonElement>(null);
  const action = useAction();
  function toggle(kind: Kind) {
    setOpen(open === kind ? null : kind);
    setText(kind === 'name' ? home.name : '');
    setOriginal(home.name);
  }
  return (
    <section className="household-options" aria-label="Haushalt einrichten">
      <h2>Haushalt einrichten</h2>
      {(['name', 'location', 'category'] as const)
        .filter((kind) => kind !== 'name' || owner)
        .map((kind) => {
          const { title, field, save } = labels[kind];
          const standard =
            kind === 'location'
              ? home.default_locations
              : home.default_categories;
          const presets = kind === 'location' ? locations : categories;
          const custom =
            kind === 'location'
              ? home.custom_locations
              : home.custom_categories;
          const label = text.trim().replace(/\s+/gu, ' ');
          const placeholderOptions =
            kind === 'location'
              ? ['Ohne Lagerort', 'Alle Lagerorte']
              : ['Alle Kategorien'];
          const duplicate =
            kind !== 'name' &&
            [...standard, ...custom, ...placeholderOptions].some(
              (entry) =>
                entry.toLocaleLowerCase('de-CH') ===
                label.toLocaleLowerCase('de-CH'),
            );
          const full =
            kind !== 'name' &&
            custom.length >= 100 &&
            !presets.some(
              (p) =>
                p.toLocaleLowerCase('de-CH') ===
                label.toLocaleLowerCase('de-CH'),
            );
          const stale = kind === 'name' && original !== home.name;
          const expanded = open === kind;
          return (
            <div className="catalog-row" key={kind}>
              <button
                type="button"
                ref={kind === 'name' ? nameToggle : undefined}
                className="secondary catalog-toggle"
                aria-disabled={action.busy}
                onClick={() => {
                  if (!action.busy) toggle(kind);
                }}
                aria-expanded={expanded}
                aria-controls={'catalog-' + kind}
              >
                <span>
                  <strong>{title}</strong>
                  <small>
                    {kind === 'name'
                      ? home.name
                      : standard.length + custom.length + ' zur Auswahl'}
                  </small>
                </span>
                <Glyph name={expanded ? 'down' : 'next'} size={18} />
              </button>
              <div id={'catalog-' + kind} hidden={!expanded}>
                {expanded && (
                  <Form
                    submit={() => {
                      if (
                        !label ||
                        duplicate ||
                        full ||
                        stale ||
                        (kind === 'name' && label === home.name)
                      )
                        return;
                      void action.run(async () => {
                        await mutate('configure_household', {
                          h: home.id,
                          g: home.g,
                          v: home.version,
                          kind,
                          label,
                        });
                        announce(
                          kind === 'name'
                            ? 'Haushaltsname geändert.'
                            : '«' + label + '» hinzugefügt.',
                          true,
                        );
                        if (kind === 'name') {
                          setOriginal(label);
                          setOpen(null);
                          nameToggle.current?.focus();
                        }
                        setText('');
                      });
                    }}
                  >
                    {kind !== 'name' && (
                      <ul className="catalog-values" aria-label={title}>
                        {[...standard, ...custom].map((v) => (
                          <li key={v}>
                            <button
                              type="button"
                              className="remove-option"
                              disabled={action.busy}
                              aria-label={v + ' entfernen'}
                              onClick={() =>
                                void action.run(async () => {
                                  await mutate('configure_household', {
                                    h: home.id,
                                    g: home.g,
                                    v: home.version,
                                    kind: 'remove_' + kind,
                                    label: v,
                                  });
                                  announce('«' + v + '» entfernt.', true);
                                })
                              }
                            >
                              <span className="catalog-pill">
                                <span>{v}</span>
                                <span
                                  aria-hidden="true"
                                  className="catalog-cross"
                                >
                                  ×
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <label>
                      {field}
                      <input
                        disabled={action.busy}
                        value={text}
                        required
                        maxLength={kind === 'name' ? 100 : 48}
                        placeholder={
                          kind === 'location'
                            ? 'z. B. Kellerregal'
                            : kind === 'category'
                              ? 'z. B. Eingemachtes'
                              : undefined
                        }
                        onChange={(e) => setText(e.target.value)}
                        aria-invalid={duplicate}
                        aria-describedby={
                          duplicate ? 'catalog-duplicate' : undefined
                        }
                      />
                    </label>
                    {full && (
                      <p>Die Liste enthält bereits 100 eigene Einträge.</p>
                    )}
                    {duplicate && (
                      <p id="catalog-duplicate" className="field-error">
                        Dieser Name ist bereits vergeben.
                      </p>
                    )}
                    {stale && (
                      <p role="alert">
                        Der Name wurde inzwischen geändert.{' '}
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            setOriginal(home.name);
                            setText(home.name);
                          }}
                        >
                          Aktuellen Namen übernehmen
                        </button>
                      </p>
                    )}
                    <button
                      disabled={
                        action.busy ||
                        !label ||
                        duplicate ||
                        full ||
                        stale ||
                        (kind === 'name' && label === home.name)
                      }
                    >
                      {save}
                    </button>
                  </Form>
                )}
              </div>
            </div>
          );
        })}
      {action.feedback}
    </section>
  );
}
