import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import { AuthForm } from './AuthPages';

const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn() }));
const identity = new AbortController();
vi.mock('../../lib/supabase/client', () => ({ backend: () => ({ auth }) }));
vi.mock('./session', () => ({
  activeScope: () => ({ signal: identity.signal }),
}));

it('zeigt abweichende Passwörter und erzeugt noch keinen Rettungscode', async () => {
  render(
    <MemoryRouter>
      <AuthForm mode="register" />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Benutzername'), {
    target: { value: 'anna' },
  });
  fireEvent.change(screen.getByLabelText('Passwort', { exact: true }), {
    target: { value: 'acht-zeichen' },
  });
  fireEvent.change(
    screen.getByLabelText('Passwort bestätigen', { exact: true }),
    { target: { value: 'anderes-passwort' } },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Weiter' }));
  expect(
    await screen.findAllByText('Die Passwörter stimmen nicht überein.'),
  ).not.toHaveLength(0);
  expect(screen.queryByLabelText('Neuer Rettungscode')).toBeNull();
});

it('meldet nach einem Kontowechsel trotz verspäteter Registrierungsantwort kein anderes Konto an', async () => {
  let finish!: () => void;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ ok: true });
        }),
    ),
  );
  try {
    render(
      <MemoryRouter initialEntries={['/auth/register']}>
        <Routes>
          <Route path="/auth/register" element={<AuthForm mode="register" />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('Benutzername'), {
      target: { value: 'Wechsel' },
    });
    fireEvent.change(screen.getByLabelText('Passwort bestätigen'), {
      target: { value: 'acht-zeichen' },
    });
    fireEvent.change(screen.getByLabelText('Passwort', { exact: true }), {
      target: { value: 'acht-zeichen' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await screen.findByLabelText('Neuer Rettungscode');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Konto erstellen' }));
    expect(fetch).toHaveBeenCalledOnce();
    identity.abort();
    await act(async () => finish());
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
