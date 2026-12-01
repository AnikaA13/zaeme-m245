import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash, createHmac } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  authIdentifier,
  canonicalUsername,
  normalizeCode,
  usernamePattern,
} from '../src/features/auth/username.js';

const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');

async function readJson(req: IncomingMessage & { body?: unknown }) {
  if (req.body !== undefined) {
    return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > 4096) throw new Error('body');
    chunks.push(Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export default async function account(
  req: IncomingMessage,
  res: ServerResponse,
) {
  res.setHeader('Cache-Control', 'private, no-store');
  function end(status: number, code?: string) {
    res
      .writeHead(status, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ code }));
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return end(405);
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json')
    return end(415);
  if (Number(req.headers['content-length']) > 4096) return end(413);
  let input;
  try {
    input = await readJson(req);
  } catch {
    return end(400);
  }
  if (!input || typeof input !== 'object') return end(400);
  const { action, password, nextCode, recoveryCode } = input;
  const username =
    typeof input.username === 'string' ? canonicalUsername(input.username) : '';
  if (
    !usernamePattern.test(username) ||
    !['register', 'recover'].includes(action) ||
    typeof password !== 'string' ||
    [...password].length < 8 ||
    Buffer.byteLength(password) > 72 ||
    typeof nextCode !== 'string' ||
    !/^[a-f0-9]{40}$/.test(normalizeCode(nextCode))
  )
    return end(400, 'invalid');
  if (
    action === 'recover' &&
    (typeof recoveryCode !== 'string' ||
      !/^[a-f0-9]{40}$/.test(normalizeCode(recoveryCode)) ||
      normalizeCode(nextCode) === normalizeCode(recoveryCode))
  )
    return end(400, 'code');
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return end(503);
  try {
    const admin = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const address =
      process.env.VERCEL === '1'
        ? req.headers['x-vercel-forwarded-for']
        : req.socket.remoteAddress;
    // Nur die vom Anbieter gesetzte Adresse verwenden. Ohne Adresse gilt ein gemeinsames Limit.
    const bucket = createHmac('sha256', key)
      .update(
        String(address || 'shared')
          .split(',')[0]
          .trim(),
      )
      .digest('hex');
    const rate = await admin.rpc('allow_account_request', { p_bucket: bucket });
    if (rate.error) return end(503);
    if (!rate.data) return end(429);
    const nextHash = digest(normalizeCode(nextCode));
    if (action === 'register') {
      const { error } = await admin.auth.admin.createUser({
        email: authIdentifier(username),
        password,
        email_confirm: true,
        app_metadata: { zaeme_recovery_digest: nextHash },
      });
      if (error) {
        if (['email_exists', 'user_already_exists'].includes(error.code ?? ''))
          return end(409, 'taken');
        return end(error.status === 422 ? 400 : 503);
      }
    } else {
      const previousHash = digest(normalizeCode(recoveryCode));
      const claim = await admin.rpc('find_account_recovery', {
        p_username: username,
        p_old_hash: previousHash,
      });
      if (claim.error) return end(503);
      if (!claim.data) return end(400, 'code');
      const { error } = await admin.auth.admin.updateUserById(claim.data, {
        password,
        app_metadata: {
          zaeme_previous_digest: previousHash,
          zaeme_next_digest: nextHash,
        },
      });
      if (error) return end(503);
    }
    return end(200);
  } catch {
    return end(503);
  }
}
