import { Hono } from 'hono';
import { z } from 'zod';
import { email, emailChangeSchema, passwordChangeSchema, profileSchema } from '../../shared/schema';
import type { App } from '../env';
import { audit, checkCode, issueCode, rateLimit, requireUser } from '../lib/auth';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { ApiError, body, now } from '../lib/http';
import { notify } from '../lib/notify';
import { getMe } from './auth';

export const me = new Hono<App>();

me.patch('/', async (c) => {
  const u = requireUser(c);
  const d = await body(c, profileSchema);
  await c.env.DB.prepare('UPDATE users SET first_name = ?, last_name = ?, business_name = ?, phone = ?, address = ?, city = ?, state = ?, zip = ?, updated_at = ? WHERE id = ?')
    .bind(d.first_name, d.last_name, u.role === 'merchant' ? d.business_name || u.business_name : null, d.phone, d.address, d.city, d.state, d.zip, now(), u.id).run();
  await audit(c, u.id, 'profile_updated', u.id);
  return c.json(await getMe(c.env.DB, u.id));
});

// Starts a code for a sensitive change. For an email change the code goes to the new address.
me.post('/code', async (c) => {
  const u = requireUser(c);
  const d = await body(c, z.object({ purpose: z.enum(['password', 'email', 'send', 'pay']), new_email: email.optional() }));
  if (d.purpose === 'email') {
    if (u.is_demo) throw new ApiError(403, 'DEMO', 'Demo accounts cannot change their email.');
    if (!d.new_email) throw new ApiError(422, 'VALIDATION', 'Enter the new email.', { next: 'Enter the new email' });
    if (await c.env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(d.new_email).first()) throw new ApiError(409, 'EMAIL_TAKEN', 'That email is already used.', { next: 'That email is already used by another account' });
    return c.json(await issueCode(c, u, 'email', { email: d.new_email }, d.new_email));
  }
  return c.json(await issueCode(c, u, d.purpose));
});

me.post('/password', async (c) => {
  const u = requireUser(c);
  if (u.is_demo) throw new ApiError(403, 'DEMO', 'Demo accounts cannot change their password.');
  await rateLimit(c, 'pw', 10, 3600_000, u.id);
  const d = await body(c, passwordChangeSchema);
  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(u.id).first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(d.current, row.password_hash))) throw new ApiError(422, 'VALIDATION', 'Your current password is not right.', { current: 'Your current password is not right' });
  await checkCode(c, u.id, 'password', d.challenge, d.code);
  const t = now();
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(await hashPassword(d.next), t, u.id),
    c.env.DB.prepare('UPDATE sessions SET ended_at = ? WHERE user_id = ? AND id != ? AND ended_at IS NULL').bind(t, u.id, u.session_id),
  ]);
  await audit(c, u.id, 'password_changed', u.id);
  c.executionCtx.waitUntil(notify(c.env, u.id, { type: 'security', title: 'Your password was changed', body: 'Your password was changed and other devices were signed out.', link: '/security', email: true }));
  return c.body(null, 204);
});

me.post('/email', async (c) => {
  const u = requireUser(c);
  const d = await body(c, emailChangeSchema);
  const ctx = await checkCode<{ email: string }>(c, u.id, 'email', d.challenge, d.code);
  if (!ctx || ctx.email !== d.next) throw new ApiError(422, 'VALIDATION', 'Ask for a new code for this email.', { code: 'Ask for a new code for this email' });
  const old = u.email;
  await c.env.DB.prepare('UPDATE users SET email = ?, updated_at = ? WHERE id = ?').bind(d.next, now(), u.id).run();
  await audit(c, u.id, 'email_changed', u.id, { from: old, to: d.next });
  return c.json(await getMe(c.env.DB, u.id));
});

me.get('/security', async (c) => {
  const u = requireUser(c);
  const t = now();
  const [sessions, events] = await Promise.all([
    c.env.DB.prepare('SELECT id, user_agent, city, country, created_at, last_seen_at, ended_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 12').bind(u.id).all<{ id: string; ended_at: number | null; expires_at: number; last_seen_at: number }>(),
    c.env.DB.prepare("SELECT action, created_at FROM audit WHERE actor_id = ? AND action IN ('login', 'login_failed', 'login_locked', 'password_changed', 'password_reset', 'email_changed', 'logout_all') ORDER BY created_at DESC LIMIT 20").bind(u.id).all(),
  ]);
  return c.json({
    sessions: sessions.results.map(({ id, ...s }) => ({ ...s, current: id === u.session_id, active: !s.ended_at && s.expires_at > t && t - s.last_seen_at < 15 * 60_000 })),
    events: events.results,
  });
});

me.get('/notifications', async (c) => {
  const u = requireUser(c);
  const r = await c.env.DB.prepare('SELECT id, type, title, body, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').bind(u.id).all();
  return c.json({ items: r.results });
});

me.get('/notifications/unread', async (c) => {
  const u = requireUser(c);
  const r = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL').bind(u.id).first<{ n: number }>();
  return c.json({ count: r?.n ?? 0 });
});

me.post('/notifications/read', async (c) => {
  const u = requireUser(c);
  const d = await body(c, z.object({ id: z.string().optional() }));
  const q = d.id
    ? c.env.DB.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id = ? AND read_at IS NULL').bind(now(), u.id, d.id)
    : c.env.DB.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').bind(now(), u.id);
  await q.run();
  return c.body(null, 204);
});
