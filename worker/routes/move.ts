import { Hono } from 'hono';
import { depositSchema, internalSchema, LIMITS, needsFor, sendSchema, withdrawSchema } from '../../shared/schema';
import type { App, SessionUser } from '../env';
import { audit, checkCode, rateLimit, requireActive } from '../lib/auth';
import { newId } from '../lib/crypto';
import { ApiError, body } from '../lib/http';
import { NAME } from '../lib/activity';
import { completeStmts, fmt, holdStmt, insertTransfer, ownAccount, run, sentToday } from '../lib/money';
import { notify } from '../lib/notify';

export const move = new Hono<App>();
const MONEY_ROLES = ['customer', 'merchant'] as const;

type Recipient = { account_id: string; user_id: string; name: string; number: string; first_name: string };

// Finds who money goes to, by account number or email. Demo and real people never pay each other.
async function findRecipient(db: D1Database, me: SessionUser, to: string): Promise<Recipient> {
  const digits = to.replace(/\D/g, '');
  const byNumber = /^\d{10}$/.test(digits) && !to.includes('@');
  const r = await db.prepare(
    `SELECT a.id AS account_id, u.id AS user_id, a.number, u.first_name, u.is_demo, ${NAME('u')} AS name FROM accounts a JOIN users u ON u.id = a.user_id
     WHERE ${byNumber ? 'a.number = ?' : 'u.email = ?'} AND a.status = 'open' AND u.role IN ('customer', 'merchant')
     ORDER BY CASE a.kind WHEN 'business' THEN 0 WHEN 'checking' THEN 1 ELSE 2 END, a.created_at LIMIT 1`,
  ).bind(byNumber ? digits : to.trim().toLowerCase()).first<Recipient & { is_demo: number }>();
  if (!r || r.is_demo !== me.is_demo) throw new ApiError(404, 'NO_RECIPIENT', 'We could not find a CyberBank customer with that email or account number.', { to: 'No CyberBank customer has that email or account number' });
  if (r.user_id === me.id) throw new ApiError(422, 'VALIDATION', 'That is your own account. Use "Between my accounts" instead.', { to: 'That is your own account' });
  return r;
}

const shortName = (r: Recipient) => {
  const parts = r.name.split(' ');
  return parts.length > 1 && r.name === `${r.first_name} ${parts.slice(1).join(' ')}` ? `${r.first_name} ${parts[parts.length - 1][0]}.` : r.name;
};

move.get('/recipient', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  await rateLimit(c, 'lookup', 40, 3600_000, u.id);
  const r = await findRecipient(c.env.DB, u, c.req.query('to') ?? '');
  const payee = await c.env.DB.prepare('SELECT 1 FROM payees WHERE user_id = ? AND account_id = ?').bind(u.id, r.account_id).first();
  return c.json({ name: shortName(r), last4: r.number.slice(-4), saved: !!payee, needs_code: !payee });
});

move.post('/internal', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  const d = await body(c, internalSchema);
  if (d.from === d.to) throw new ApiError(422, 'VALIDATION', 'Pick two different accounts.', { to: 'Pick a different account' });
  await ownAccount(c, u.id, d.from, 'The account to move from');
  await ownAccount(c, u.id, d.to, 'The account to move to');
  const id = newId();
  await run(c.env.DB, [
    insertTransfer(c.env.DB, { id, kind: 'internal', from_account_id: d.from, to_account_id: d.to, amount_cents: d.amount, memo: d.memo, status: 'pending', needs: null, created_by: u.id }),
    ...completeStmts(c.env.DB, { id, from_account_id: d.from, to_account_id: d.to, amount_cents: d.amount }, { held: false }),
  ]);
  await audit(c, u.id, 'transfer_internal', id, { cents: d.amount });
  return c.json({ id, status: 'completed' }, 201);
});

move.post('/send', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  await rateLimit(c, 'send', 30, 3600_000, u.id);
  const d = await body(c, sendSchema);
  const from = await ownAccount(c, u.id, d.from, 'The account to send from');
  const to = await findRecipient(c.env.DB, u, d.to);
  const saved = await c.env.DB.prepare('SELECT 1 FROM payees WHERE user_id = ? AND account_id = ?').bind(u.id, to.account_id).first();
  if (d.amount > from.balance_cents - from.held_cents) throw new ApiError(422, 'VALIDATION', 'Not enough available money.', { amount: `You have ${fmt(from.balance_cents - from.held_cents)} available in this account` });
  if ((await sentToday(c.env.DB, u.id)) + d.amount > LIMITS.dailySend) throw new ApiError(422, 'VALIDATION', 'This would go over your daily limit.', { amount: `You can send up to ${fmt(LIMITS.dailySend)} a day` });
  // New recipients always need a code, so a stolen session alone cannot drain the account.
  if (!saved) await checkCode(c, u.id, 'send', d.challenge, d.code);
  const id = newId();
  const needs = needsFor(d.amount);
  const base = { id, kind: 'send', from_account_id: from.id, to_account_id: to.account_id, amount_cents: d.amount, memo: d.memo, needs, created_by: u.id };
  const stmts = needs
    ? [insertTransfer(c.env.DB, { ...base, status: 'pending' }), holdStmt(c.env.DB, from.id, d.amount)]
    : [insertTransfer(c.env.DB, { ...base, status: 'pending' }), ...completeStmts(c.env.DB, { id, from_account_id: from.id, to_account_id: to.account_id, amount_cents: d.amount }, { held: false })];
  if (d.save_payee && !saved) stmts.push(c.env.DB.prepare('INSERT OR IGNORE INTO payees (id, user_id, account_id, created_at) VALUES (?, ?, ?, ?)').bind(newId(), u.id, to.account_id, Date.now()));
  await run(c.env.DB, stmts);
  await audit(c, u.id, needs ? 'transfer_held' : 'transfer_sent', id, { cents: d.amount, to: to.user_id, new_recipient: !saved });
  const who = u.business_name ?? `${u.first_name} ${u.last_name}`;
  if (!needs) c.executionCtx.waitUntil(notify(c.env, to.user_id, { type: 'received', title: `You received ${fmt(d.amount)}`, body: `${who} sent you ${fmt(d.amount)}${d.memo ? `: "${d.memo}"` : '.'}`, link: `/activity/${id}`, email: true }));
  return c.json({ id, status: needs ? 'pending' : 'completed', needs }, 201);
});

move.post('/deposit', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  await rateLimit(c, 'deposit', 20, 86400_000, u.id);
  const d = await body(c, depositSchema);
  const to = await ownAccount(c, u.id, d.to, 'The account to deposit into');
  const id = newId();
  const review = d.amount > LIMITS.instantDeposit;
  const base = { id, kind: 'deposit', from_account_id: null, to_account_id: to.id, amount_cents: d.amount, memo: d.memo ?? 'Mobile check deposit', status: 'pending', needs: review ? 'employee' : null, created_by: u.id };
  await run(c.env.DB, review ? [insertTransfer(c.env.DB, base)] : [insertTransfer(c.env.DB, base), ...completeStmts(c.env.DB, { id, from_account_id: null, to_account_id: to.id, amount_cents: d.amount }, { held: false })]);
  await audit(c, u.id, review ? 'deposit_held' : 'deposit', id, { cents: d.amount });
  return c.json({ id, status: review ? 'pending' : 'completed' }, 201);
});

move.post('/withdraw', async (c) => {
  const u = requireActive(c, [...MONEY_ROLES]);
  const d = await body(c, withdrawSchema);
  const from = await ownAccount(c, u.id, d.from, 'The account to withdraw from');
  if (d.amount > from.balance_cents - from.held_cents) throw new ApiError(422, 'VALIDATION', 'Not enough available money.', { amount: `You have ${fmt(from.balance_cents - from.held_cents)} available` });
  if (d.amount > 5_000_00) throw new ApiError(422, 'VALIDATION', 'Too much at once.', { amount: 'You can withdraw up to $5,000 at a time' });
  const id = newId();
  await run(c.env.DB, [
    insertTransfer(c.env.DB, { id, kind: 'withdraw', from_account_id: from.id, to_account_id: null, amount_cents: d.amount, memo: d.memo ?? 'Cash withdrawal', status: 'pending', needs: null, created_by: u.id }),
    ...completeStmts(c.env.DB, { id, from_account_id: from.id, to_account_id: null, amount_cents: d.amount }, { held: false }),
  ]);
  await audit(c, u.id, 'withdraw', id, { cents: d.amount });
  return c.json({ id, status: 'completed' }, 201);
});
