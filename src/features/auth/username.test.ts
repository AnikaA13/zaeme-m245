import { expect, it } from 'vitest';
import { usernameError } from './username';
import { nameValue } from '../../lib/operations/protocol';
import { recent } from '../inventory/read';

it('nennt beim Benutzernamen das Feld und die unzulässigen Zeichen', () => {
  expect(usernameError(' Anna_2 ')).toBe('');
  expect(usernameError('jörg müller')).toMatch(
    /^Benutzername: Nicht erlaubt sind «ö», Leerzeichen, «ü»\. Erlaubt sind 3 bis 32 Zeichen/,
  );
  expect(usernameError('ab')).toMatch(/^Benutzername: Zu kurz\./);
  expect(usernameError('-anna')).toMatch(
    /^Benutzername: Beginne mit einem Buchstaben oder einer Ziffer\./,
  );
});
it('nennt bei Namensfeldern das Feld und die zulässigen Zeichen', () => {
  expect(nameValue(' Milch ', 'Produktname')).toBe('Milch');
  expect(() => nameValue('  ', 'Produktname')).toThrow(
    'Produktname fehlt. Erlaubt sind 1 bis 100 Zeichen: Buchstaben, Ziffern, Leerzeichen und Satzzeichen.',
  );
  expect(() => nameValue('x'.repeat(101), 'Produktname')).toThrow(
    /^Produktname ist zu lang\./,
  );
});
it('kennzeichnet neue und geänderte Vorratseinträge für 24 Stunden', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  const old = '2026-12-01T12:00:00Z';
  expect(recent({ created_at: '2026-12-14T08:00:00Z' }, now)).toBe('Neu');
  expect(
    recent({ created_at: old, updated_at: '2026-12-13T13:00:00Z' }, now),
  ).toBe('Geändert');
  expect(recent({ created_at: old, updated_at: old }, now)).toBe('');
  expect(recent({}, now)).toBe('');
});
