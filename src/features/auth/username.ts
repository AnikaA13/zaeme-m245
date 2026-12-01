export const usernamePattern = /^[a-z0-9][a-z0-9_-]{2,31}$/;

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
