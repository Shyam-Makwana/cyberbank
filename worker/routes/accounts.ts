import { Hono } from 'hono';
import { z } from 'zod';
import { disputeSchema, LIMITS, openAccountSchema, type Account } from '../../shared/schema';
import type { App } from '../env';
import { audit, rateLimit, requireActive, requireUser } from '../lib/auth';
import { newId } from '../lib/crypto';
import { ApiError, body, conflict, notFound, now } from '../lib/http';
import { NAME, listActivity, toActivity, TRANSFER_SQL, type TransferRow } from '../lib/activity';
import { newAccountNumber, ownAccount, releaseStmts, run } from '../lib/money';

export const accounts = new Hono<App>();
const MONEY_ROLES = ['customer', 'merchant'] as const;

accounts.get('/accounts', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const [list, requests, pending] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM accounts WHERE user_id = ? AND status = 'open' ORDER BY created_at").bind(u.id).all<Account>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM payment_requests WHERE customer_id = ? AND status = 'pending'").bind(u.id).first<{ n: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM transfers t JOIN accounts a ON a.id = COALESCE(t.from_account_id, t.to_account_id) WHERE a.user_id = ? AND t.status = 'pending'").bind(u.id).first<{ n: number }>(),
  ]);
  const items = list.results;
  return c.json({
    items,
    total_cents: items.reduce((s, a) => s + a.balance_cents, 0),
    available_cents: items.reduce((s, a) => s + a.balance_cents - a.held_cents, 0),
    requests_pending: requests?.n ?? 0,
    transfers_pending: pending?.n ?? 0,
  });
});

accounts.post('/accounts', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  await rateLimit(c, 'open', 10, 86400_000, u.id);
  const d = await body(c, openAccountSchema);
  if (d.kind === 'business' && u.role !== 'merchant') throw new ApiError(422, 'VALIDATION', 'Business accounts are for merchants.', { kind: 'Pick checking or savings' });
  const open = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM accounts WHERE user_id = ? AND status = 'open'").bind(u.id).first<{ n: number }>();
  if ((open?.n ?? 0) >= 5) throw conflict('You can have up to 5 open accounts.');
  const id = newId();
  await c.env.DB.prepare('INSERT INTO accounts (id, user_id, number, kind, nickname, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, u.id, await newAccountNumber(c.env.DB), d.kind, d.nickname || null, now()).run();
  await audit(c, u.id, 'account_opened', id, { kind: d.kind });
  return c.json(await c.env.DB.prepare('SELECT * FROM accounts WHERE id = ?').bind(id).first(), 201);
});

accounts.patch('/accounts/:id', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const a = await ownAccount(c, u.id, c.req.param('id'));
  const d = await body(c, z.object({ nickname: z.string().trim().max(30) }));
  await c.env.DB.prepare('UPDATE accounts SET nickname = ? WHERE id = ?').bind(d.nickname || null, a.id).run();
  return c.body(null, 204);
});

accounts.post('/accounts/:id/close', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  const a = await ownAccount(c, u.id, c.req.param('id'));
  if (a.balance_cents !== 0 || a.held_cents !== 0) throw conflict('Move the money out first. You can only close an account with a $0.00 balance.');
  const open = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM accounts WHERE user_id = ? AND status = 'open'").bind(u.id).first<{ n: number }>();
  if ((open?.n ?? 0) <= 1) throw conflict('You need at least one open account.');
  const r = await c.env.DB.prepare("UPDATE accounts SET status = 'closed', closed_at = ? WHERE id = ? AND balance_cents = 0 AND held_cents = 0").bind(now(), a.id).run();
  if (!r.meta.changes) throw conflict('Move the money out first.');
  await audit(c, u.id, 'account_closed', a.id);
  return c.body(null, 204);
});

accounts.get('/activity', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const q = c.req.query();
  if (q.account) await ownAccount(c, u.id, q.account).catch(async () => {
    const closed = await c.env.DB.prepare('SELECT 1 FROM accounts WHERE id = ? AND user_id = ?').bind(q.account, u.id).first();
    if (!closed) throw notFound('That account');
  });
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const items = await listActivity(c.env.DB, u.id, { account: q.account, kind: q.kind || undefined, status: ['pending', 'completed', 'declined', 'cancelled'].includes(q.status) ? q.status : undefined, q: q.q?.slice(0, 60) || undefined, from: num(q.from), to: num(q.to), before: num(q.before), limit: num(q.limit) });
  return c.json({ items });
});

accounts.get('/statements', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const { account, month } = c.req.query();
  if (!account || !/^\d{4}-\d{2}$/.test(month ?? '')) throw new ApiError(422, 'VALIDATION', 'Pick an account and a month.');
  const a = await c.env.DB.prepare('SELECT * FROM accounts WHERE id = ? AND user_id = ?').bind(account, u.id).first<Account>();
  if (!a) throw notFound('That account');
  const [y, m] = month!.split('-').map(Number);
  const start = Date.UTC(y, m - 1, 1), end = Date.UTC(y, m, 1);
  const before = await c.env.DB.prepare('SELECT balance_after FROM ledger WHERE account_id = ? AND created_at < ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(a.id, start).first<{ balance_after: number }>();
  const items = (await listActivity(c.env.DB, u.id, { account: a.id, from: start, to: end, limit: 200 })).filter((x) => x.status === 'completed').reverse();
  const opening = before?.balance_after ?? 0;
  const closing = items.length ? items[items.length - 1].balance_after ?? opening : opening;
  return c.json({ account: a, month, opening_cents: opening, closing_cents: closing, items,
    money_in: items.filter((x) => x.signed_cents > 0).reduce((s, x) => s + x.signed_cents, 0),
    money_out: items.filter((x) => x.signed_cents < 0).reduce((s, x) => s - x.signed_cents, 0) });
});

accounts.get('/transfers/:id', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const t = await c.env.DB.prepare(`${TRANSFER_SQL} WHERE t.id = ?`).bind(c.req.param('id')).first<TransferRow>();
  if (!t || (t.from_user !== u.id && t.to_user !== u.id)) throw notFound('That transaction');
  const dispute = await c.env.DB.prepare('SELECT id, reason, status, resolution_note, created_at, decided_at FROM disputes WHERE transfer_id = ?').bind(t.id).first();
  const refund = await c.env.DB.prepare('SELECT id, amount_cents, created_at FROM transfers WHERE reverses_id = ?').bind(t.id).first();
  const canDispute = !dispute && t.status === 'completed' && t.from_user === u.id && t.to_user !== u.id && ['send', 'payment'].includes(t.kind)
    && now() - (t.completed_at ?? t.created_at) < LIMITS.disputeDays * 86400_000;
  return c.json({
    ...toActivity(t, u.id), from_name: t.from_name, to_name: t.to_name, from_number: t.from_number, to_number: t.to_number,
    from_kind: t.from_kind, to_kind: t.to_kind, needs: t.needs, decline_reason: t.decline_reason, decided_at: t.decided_at, completed_at: t.completed_at,
    is_sender: t.from_user === u.id, can_cancel: t.status === 'pending' && t.created_by === u.id, can_dispute: canDispute, dispute, refund,
  });
});

accounts.post('/transfers/:id/cancel', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const t = await c.env.DB.prepare("SELECT * FROM transfers WHERE id = ? AND created_by = ? AND status = 'pending'").bind(c.req.param('id'), u.id)
    .first<{ id: string; from_account_id: string | null; amount_cents: number; kind: string }>();
  if (!t) throw conflict('This can no longer be cancelled.');
  await run(c.env.DB, releaseStmts(c.env.DB, t, 'cancelled', u.id, null));
  await audit(c, u.id, 'transfer_cancelled', t.id);
  return c.body(null, 204);
});

accounts.post('/transfers/:id/dispute', async (c) => {
  const u = requireActive(c, ['customer']);
  await rateLimit(c, 'dispute', 10, 86400_000, u.id);
  const d = await body(c, disputeSchema);
  const t = await c.env.DB.prepare(`${TRANSFER_SQL} WHERE t.id = ?`).bind(c.req.param('id')).first<TransferRow>();
  if (!t || t.from_user !== u.id) throw notFound('That transaction');
  if (t.status !== 'completed' || !['send', 'payment'].includes(t.kind) || t.to_user === u.id) throw conflict('Only payments and transfers you sent to someone else can be disputed.');
  if (now() - (t.completed_at ?? t.created_at) > LIMITS.disputeDays * 86400_000) throw conflict(`Disputes must be raised within ${LIMITS.disputeDays} days.`);
  const id = newId();
  try {
    await c.env.DB.prepare("INSERT INTO disputes (id, transfer_id, user_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)").bind(id, t.id, u.id, d.reason, now()).run();
  } catch {
    throw conflict('This transaction already has a dispute.');
  }
  await audit(c, u.id, 'dispute_opened', t.id);
  return c.json({ id }, 201);
});

accounts.get('/payees', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  const r = await c.env.DB.prepare(
    `SELECT p.id, p.nickname, a.number, a.kind, ${NAME('o')} AS name FROM payees p JOIN accounts a ON a.id = p.account_id JOIN users o ON o.id = a.user_id
     WHERE p.user_id = ? AND a.status = 'open' ORDER BY p.created_at DESC`,
  ).bind(u.id).all();
  return c.json({ items: r.results });
});

accounts.delete('/payees/:id', async (c) => {
  const u = requireUser(c, [...MONEY_ROLES]);
  await c.env.DB.prepare('DELETE FROM payees WHERE id = ? AND user_id = ?').bind(c.req.param('id'), u.id).run();
  return c.body(null, 204);
});
