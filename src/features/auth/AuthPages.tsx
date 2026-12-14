import { useState } from 'react';
import { Link } from 'react-router';
import { Form, Password, useAction } from '../../components/ui/Forms';
import { backend } from '../../lib/supabase/client';
import { FormError, passwordValid } from '../../lib/operations/protocol';
import { activeScope } from './session';
import { intent } from './intent';
import {
  canonicalUsername,
  usernameError,
  newRecoveryCode,
  normalizeCode,
  authIdentifier,
} from './username';

const retry = 'Die Verbindung ist fehlgeschlagen. Versuche es erneut.';

async function changeAccount(
  body: Record<string, string>,
  signal: AbortSignal,
) {
  let response;
  try {
    response = await fetch('/api/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal,
    });
  } catch {
    throw new FormError(
      'Antwort fehlt. Versuche die Anmeldung mit deinem gewählten Passwort. Bewahre deinen gespeicherten Rettungscode auf.',
    );
  }
  if (response.ok) return;
  if (response.status === 429)
    throw new FormError(
      'Zu viele Versuche. Warte 15 Minuten und versuche es erneut.',
    );
  if (response.status === 409)
    throw new FormError('Dieser Benutzername ist bereits vergeben.');
  const result = await response.json().catch(() => ({}));
  if (result.code === 'code')
    throw new FormError('Benutzername oder Rettungscode stimmen nicht.');
  if (response.status === 400)
    throw new FormError(
      'Die Angaben wurden nicht angenommen. Prüfe den Benutzernamen (3 bis 32 Zeichen: a–z, 0–9, Bindestrich, Unterstrich), das Passwort (mindestens acht Zeichen) und den Rettungscode.',
    );
  throw new FormError(retry);
}

export function AuthForm({ mode }: { mode: 'login' | 'register' | 'forgot' }) {
  const creating = mode === 'register';
  const recovering = mode === 'forgot';
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [oldCode, setOldCode] = useState('');
  const [nextCode, setNextCode] = useState('');
  const [copied, setCopied] = useState(false);
  const action = useAction();
  const title = creating
    ? 'Konto erstellen'
    : recovering
      ? 'Passwort vergessen?'
      : 'Anmelden';
  async function submit() {
    const scope = activeScope();
    const username = canonicalUsername(name);
    const invalid = usernameError(name);
    if (invalid) throw new FormError(invalid);
    if (mode !== 'login') {
      if (password !== confirmation)
        throw new FormError('Die Passwörter stimmen nicht überein.');
      if (
        !passwordValid(password) ||
        new TextEncoder().encode(password).length > 72
      )
        throw new FormError(
          'Passwort: Verwende mindestens acht Zeichen. Sehr lange Passwörter mit mehr als 72 Bytes sind nicht möglich.',
        );
      if (recovering && !/^[a-f0-9]{40}$/.test(normalizeCode(oldCode)))
        throw new FormError('Gib deinen vollständigen Rettungscode ein.');
      if (!nextCode) {
        setNextCode(newRecoveryCode());
        return;
      }
      if (!copied)
        throw new FormError('Speichere den Rettungscode, bevor du fortfährst.');
      intent.expectAccount(authIdentifier(username));
      await changeAccount(
        {
          action: creating ? 'register' : 'recover',
          username,
          password,
          nextCode,
          ...(recovering ? { recoveryCode: oldCode } : {}),
        },
        scope.signal,
      );
      if (scope.signal.aborted) return;
    }
    intent.expectAccount(authIdentifier(username));
    const { error } = await backend().auth.signInWithPassword({
      email: authIdentifier(username),
      password,
    });
    if (scope.signal.aborted) return;
    if (error)
      throw new FormError(
        error.code === 'invalid_credentials'
          ? 'Benutzername oder Passwort stimmen nicht.'
          : error.status === 429
            ? 'Zu viele Versuche. Warte kurz und versuche es erneut.'
            : retry,
      );
  }
  return (
    <>
      <h1>{title}</h1>
      <Form submit={() => void action.run(submit)}>
        <label>
          Benutzername
          <input
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {creating && (
          <p>
            3–32 Zeichen: Buchstaben a–z ohne Umlaute, Ziffern 0–9, Bindestrich
            und Unterstrich. Keine Leerzeichen. Gross- und Kleinschreibung
            spielen keine Rolle.
          </p>
        )}
        {recovering && (
          <label>
            Bisheriger Rettungscode
            <input
              required
              type="password"
              autoComplete="off"
              value={oldCode}
              onChange={(e) => setOldCode(e.target.value)}
            />
          </label>
        )}
        <Password
          value={password}
          fresh={mode !== 'login'}
          label={recovering ? 'Neues Passwort' : 'Passwort'}
          onChange={setPassword}
        />
        {mode !== 'login' && (
          <>
            <Password
              fresh
              label="Passwort bestätigen"
              value={confirmation}
              onChange={setConfirmation}
            />
            {confirmation && confirmation !== password && (
              <small role="alert">Die Passwörter stimmen nicht überein.</small>
            )}
            <p>Verwende mindestens acht Zeichen für dein Passwort.</p>
          </>
        )}
        {nextCode && (
          <section aria-label="Rettungscode sichern">
            <label>
              Neuer Rettungscode
              <input
                readOnly
                value={nextCode}
                autoComplete="off"
                onFocus={(e) => e.target.select()}
              />
            </label>
            <p>
              Speichere diesen Code privat, etwa in deinem Passwortmanager.
              Damit kannst du dein Passwort einmal zurücksetzen.
            </p>
            <label>
              <input
                type="checkbox"
                checked={copied}
                onChange={(e) => setCopied(e.target.checked)}
              />
              Ich habe den Rettungscode gespeichert.
            </label>
          </section>
        )}
        {action.feedback}
        <button
          disabled={
            action.busy ||
            (!!nextCode && !copied) ||
            (mode !== 'login' && confirmation !== password)
          }
        >
          {mode === 'login'
            ? 'Anmelden'
            : !nextCode
              ? 'Weiter'
              : creating
                ? 'Konto erstellen'
                : 'Passwort speichern'}
        </button>
      </Form>
      {mode === 'login' && (
        <>
          <Link to="/auth/register">Konto erstellen</Link>
          <Link to="/auth/forgot-password">Passwort vergessen?</Link>
        </>
      )}
      {mode !== 'login' && <Link to="/auth/login">Zur Anmeldung</Link>}
      <Link to="/welcome" onClick={() => intent.clear()}>
        Abbrechen
      </Link>
    </>
  );
}
