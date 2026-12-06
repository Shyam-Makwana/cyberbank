import { getCookie, setCookie } from 'hono/cookie';
import { LIMITS, type Role } from '../../shared/schema';
import type { Ctx, SessionUser } from '../env';
import { randomToken, sha256, newId } from './crypto';
import { ApiError, now } from './http';
import { codeMail, sendMail } from './mail';

export const USER_COLS = 'u.id, u.email, u.role, u.first_name, u.last_name, u.business_name, u.phone, u.address, u.city, u.state, u.zip, u.status, u.is_demo';
const SESSION = 'cb_session';
const DEVICE = 'cb_device';
const cookieOpts = { httpOnly: true, secure: true, sameSite: 'Strict', path: '/' } as const;

export async function loadUser(c: Ctx): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION);
  if (!token) return null;
  const id = await sha256(token);
  const row = await c.env.DB.prepare(
    `SELECT ${USER_COLS}, s.id AS session_id, s.last_seen_at, s.expires_at, s.ended_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
  ).bind(id).first<SessionUser & { last_seen_at: number; expires_at: number; ended_at: number | null }>();
  const t = now();
  if (!row || row.ended_at || row.expires_at < t || t - row.last_seen_at > LIMITS.idleMs) return null;
  if (t - row.last_seen_at > 60_000) c.executionCtx.waitUntil(c.env.DB.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').bind(t, id).run());
  const { last_seen_at: _a, expires_at: _b, ended_at: _c, ...user } = row;
  return user;
}

export function requireUser(c: Ctx, roles?: Role[]): SessionUser {
  const u = c.get('user');
  if (!u) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in again.');
  if (roles && !roles.includes(u.role)) throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this.');
  return u;
}

// Frozen users can look around but cannot move money.
export function requireActive(c: Ctx, roles?: Role[]) {
  const u = requireUser(c, roles);
  if (u.status === 'frozen') throw new ApiError(403, 'FROZEN', 'Your profile is on hold. Please contact the bank before moving money.');
  return u;
}

export async function startSession(c: Ctx, userId: string) {
  const token = randomToken();
  const t = now();
  let device = getCookie(c, DEVICE);
  if (!device || device.length < 20) {
    device = randomToken(16);
    setCookie(c, DEVICE, device, { ...cookieOpts, maxAge: 400 * 86400 });
  }
  const cf = (c.req.raw as { cf?: { city?: string; country?: string } }).cf;
  const seen = await c.env.DB.prepare('SELECT 1 FROM sessions WHERE user_id = ? AND device_id = ? LIMIT 1').bind(userId, device).first();
  await c.env.DB.prepare('INSERT INTO sessions (id, user_id, device_id, user_agent, city, country, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(await sha256(token), userId, device, (c.req.header('user-agent') ?? '').slice(0, 200), cf?.city ?? null, cf?.country ?? null, t, t, t + LIMITS.sessionMs).run();
  setCookie(c, SESSION, token, { ...cookieOpts, maxAge: LIMITS.sessionMs / 1000 });
  return { newDevice: !seen };
}

export async function endSession(c: Ctx) {
  const token = getCookie(c, SESSION);
  if (token) await c.env.DB.prepare('UPDATE sessions SET ended_at = ? WHERE id = ?').bind(now(), await sha256(token)).run();
  setCookie(c, SESSION, '', { ...cookieOpts, maxAge: 0 });
}

export async function rateLimit(c: Ctx, name: string, max: number, windowMs: number, who?: string) {
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const key = `${name}:${who ?? ip}`;
  const t = now();
  const row = await c.env.DB.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN window_start < ?2 - ?3 THEN 1 ELSE count + 1 END,
       window_start = CASE WHEN window_start < ?2 - ?3 THEN ?2 ELSE window_start END
     RETURNING count`,
  ).bind(key, t, windowMs).first<{ count: number }>();
  if ((row?.count ?? 0) > max) throw new ApiError(429, 'RATE_LIMITED', 'Too many tries. Please wait a few minutes and try again.');
}

export async function audit(c: Ctx, actorId: string | null, action: string, target?: string | null, detail?: unknown) {
  const ip = c.req.header('cf-connecting-ip');
  await c.env.DB.prepare('INSERT INTO audit (id, actor_id, action, target, detail, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(newId(), actorId, action, target ?? null, detail === undefined ? null : JSON.stringify(detail), ip ? (await sha256(ip)).slice(0, 16) : null, now()).run();
}

const WHY: Record<string, string> = {
  login: 'finish signing in', send: 'confirm this transfer', pay: 'confirm this payment', email: 'change your email', password: 'change your password',
};

// Codes are 6 digits, stored hashed, valid 10 minutes, 5 tries. Demo users see theirs on screen instead of by email.
export async function issueCode(c: Ctx, user: { id: string; email: string; is_demo: number }, purpose: string, context?: unknown, to = user.email) {
  await rateLimit(c, `code:${purpose}`, 8, 15 * 60_000, user.id);
  const id = newId();
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  const t = now();
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE codes SET used_at = ? WHERE user_id = ? AND purpose = ? AND used_at IS NULL').bind(t, user.id, purpose),
    c.env.DB.prepare('INSERT INTO codes (id, user_id, purpose, code_hash, context, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, user.id, purpose, await sha256(`${id}:${code}`), context === undefined ? null : JSON.stringify(context), t + LIMITS.codeMs, t),
  ]);
  const show = user.is_demo === 1 || c.env.DEV_SHOW_CODES === '1';
  if (!show) c.executionCtx.waitUntil(sendMail(c.env, { to, subject: `Your CyberBank code is ${code}`, html: codeMail(code, WHY[purpose] ?? 'continue') }));
  return { challenge: id, sent_to: maskEmail(to), ...(show ? { demo_code: code } : {}) };
}

export async function checkCode<T = unknown>(c: Ctx, userId: string, purpose: string, challenge: string | undefined, code: string | undefined): Promise<T | null> {
  if (!challenge || !code) throw new ApiError(428, 'CODE_REQUIRED', 'Enter the code we sent you.');
  const row = await c.env.DB.prepare('SELECT * FROM codes WHERE id = ? AND user_id = ? AND purpose = ?').bind(challenge, userId, purpose)
    .first<{ code_hash: string; attempts: number; expires_at: number; used_at: number | null; context: string | null }>();
  if (!row || row.used_at || row.expires_at < now() || row.attempts >= 5) throw new ApiError(410, 'CODE_EXPIRED', 'This code has expired. Ask for a new one.', { code: 'This code has expired. Ask for a new one.' });
  if (row.code_hash !== await sha256(`${challenge}:${code}`)) {
    await c.env.DB.prepare('UPDATE codes SET attempts = attempts + 1 WHERE id = ?').bind(challenge).run();
    const left = 4 - row.attempts;
    throw new ApiError(422, 'CODE_WRONG', 'That code is not right.', { code: left > 0 ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Ask for a new code.' });
  }
  const used = await c.env.DB.prepare('UPDATE codes SET used_at = ? WHERE id = ? AND used_at IS NULL').bind(now(), challenge).run();
  if (!used.meta.changes) throw new ApiError(410, 'CODE_EXPIRED', 'This code was already used.');
  return row.context ? (JSON.parse(row.context) as T) : null;
}

export const maskEmail = (e: string) => e.replace(/^(.)(.*)(.@.*)$/, (_, a, b, z) => a + '*'.repeat(Math.min(b.length, 6)) + z);
