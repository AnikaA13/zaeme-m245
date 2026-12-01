import { validToken } from '../../lib/operations/protocol';
type Intent = {
  purpose: 'join' | 'create';
  token: string;
  until: number;
  email?: string;
  user?: string;
};
const key = 'zaeme-email-intent';
const lifetime = 15 * 60_000;
let current: Intent | null = null;
export const intent = {
  set(purpose: Intent['purpose'], token = '') {
    this.clear();
    current = {
      purpose,
      token: validToken(token) ? token : '',
      until: Date.now() + lifetime,
    };
  },
  get() {
    if (current && current.until <= Date.now()) this.clear();
    return current;
  },
  bind(user: string, email: string | undefined) {
    const i = this.get();
    if (!i) return;
    if (
      (i.user && i.user !== user) ||
      (i.email && i.email !== email?.toLowerCase())
    )
      this.clear();
    else {
      i.user = user;
      sessionStorage.removeItem(key);
    }
  },
  expectAccount(identifier: string) {
    const i = this.get();
    if (i) i.email = identifier.toLowerCase();
  },
  clear() {
    current = null;
    sessionStorage.removeItem(key);
  },
};
export function captureEntry(url: URL) {
  const path = url.pathname;
  if (path === '/join' && url.hash) {
    const value = new URLSearchParams(url.hash.slice(1)).get('invite') ?? '';
    intent.set('join', validToken(value) ? value : '');
  }
  if (path === '/auth/callback' || path === '/auth/reset-password') {
    return true;
  }
  return false;
}
