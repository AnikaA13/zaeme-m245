export const usernamePattern = /^[a-z0-9][a-z0-9_-]{2,31}$/;

/** Nennt Feld, zulässige Zeichen und die konkret unzulässigen Zeichen. */
export function usernameError(value: string) {
  const username = value.trim().toLowerCase();
  if (usernamePattern.test(username)) return '';
  const rules =
    ' Erlaubt sind 3 bis 32 Zeichen: Buchstaben a–z ohne Umlaute, Ziffern 0–9, Bindestrich (-) und Unterstrich (_).';
  const unknown = [...new Set(username.match(/[^a-z0-9_-]/g) ?? [])].map(
    (sign) => (/\s/.test(sign) ? 'Leerzeichen' : '«' + sign + '»'),
  );
  if (unknown.length)
    return (
      'Benutzername: Nicht erlaubt ' +
      (unknown.length === 1 ? 'ist ' : 'sind ') +
      [...new Set(unknown)].join(', ') +
      '.' +
      rules
    );
  if (username.length < 3 || username.length > 32)
    return (
      'Benutzername: ' + (username.length < 3 ? 'Zu kurz.' : 'Zu lang.') + rules
    );
  return (
    'Benutzername: Beginne mit einem Buchstaben oder einer Ziffer.' + rules
  );
}
export function canonicalUsername(value: string) {
  return value.trim().toLowerCase();
}

export function authIdentifier(username: string) {
  return canonicalUsername(username) + '@login.zaeme.invalid';
}

// 160 zufällige Bits. Bindestriche dienen ausschliesslich der Lesbarkeit.
export function newRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
    .match(/.{5}/g)!
    .join('-');
}

export function normalizeCode(code: string) {
  return code.replace(/[\s-]/g, '').toLowerCase();
}
