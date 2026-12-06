import { Hono } from 'hono';
import { payRequestSchema, requestSchema } from '../../shared/schema';
import type { App } from '../env';
import { audit, checkCode, rateLimit, requireActive, requireUser } from '../lib/auth';
import { newId } from '../lib/crypto';
import { ApiError, body, conflict, notFound, now } from '../lib/http';
import { NAME } from '../lib/activity';
import { completeStmts, fmt, insertTransfer, ownAccount, run } from '../lib/money';
import { notify } from '../lib/notify';

export const requests = new Hono<App>();

type Req = { id: string; merchant_id: string; merchant_account_id: string; customer_id: string; amount_cents: number; note: string | null; status: string; merchant_name: string };

const REQ_SQL = `SELECT r.*, ${NAME('m')} AS merchant_name, ${NAME('cu')} AS customer_name, cu.email AS customer_email
  FROM payment_requests r JOIN users m ON m.id = r.merchant_id JOIN users cu ON cu.id = r.customer_id`;

requests.get('/', async (c) => {
  const u = requireUser(c, ['customer', 'merchant']);
  const col = u.role === 'merchant' ? 'r.merchant_id' : 'r.customer_id';
  const r = await c.env.DB.prepare(`${REQ_SQL} WHERE ${col} = ? ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 100`).bind(u.id).all();
  return c.json({ items: r.results });
});

requests.post('/', async (c) => {
  const u = requireActive(c, ['merchant']);
  await rateLimit(c, 'request', 30, 3600_000, u.id);
  const d = await body(c, requestSchema);
  const acct = await ownAccount(c, u.id, d.account, 'The account to be paid into');
  if (d.amount > 10_000_00) throw new ApiError(422, 'VALIDATION', 'Too much for one request.', { amount: 'Requests can be up to $10,000' });
  const cust = await c.env.DB.prepare("SELECT id, is_demo FROM users WHERE email = ? AND role = 'customer'").bind(d.customer).first<{ id: string; is_demo: number }>();
  if (!cust || cust.is_demo !== u.is_demo) throw new ApiError(404, 'NO_CUSTOMER', 'No customer has that email.', { customer: 'No CyberBank customer has that email' });
  const id = newId();
  await c.env.DB.prepare("INSERT INTO payment_requests (id, merchant_id, merchant_account_id, customer_id, amount_cents, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)")
    .bind(id, u.id, acct.id, cust.id, d.amount, d.note, now()).run();
  await audit(c, u.id, 'request_created', id, { cents: d.amount });
  c.executionCtx.waitUntil(notify(c.env, cust.id, { type: 'request', title: `${u.business_name ?? u.first_name} asked you to pay ${fmt(d.amount)}`, body: d.note ? `"${d.note}"` : 'Review it and pay or decline.', link: '/requests', email: true }));
  return c.json({ id }, 201);
});

async function load(c: Parameters<typeof requireUser>[0], id: string) {
  const r = await c.env.DB.prepare(`${REQ_SQL} WHERE r.id = ?`).bind(id).first<Req>();
  if (!r) throw notFound('That request');
  return r;
}

requests.post('/:id/pay', async (c) => {
  const u = requireActive(c, ['customer']);
  const r = await load(c, c.req.param('id'));
  if (r.customer_id !== u.id) throw notFound('That request');
  if (r.status !== 'pending') throw conflict('This request was already handled.');
  const d = await body(c, payRequestSchema);
  const from = await ownAccount(c, u.id, d.from, 'The account to pay from');
  if (r.amount_cents > from.balance_cents - from.held_cents) throw new ApiError(422, 'VALIDATION', 'Not enough available money.', { from: `You have ${fmt(from.balance_cents - from.held_cents)} available in this account` });
  await checkCode(c, u.id, 'pay', d.challenge, d.code);
  const id = newId();
  const t = now();
  await run(c.env.DB, [
    insertTransfer(c.env.DB, { id, kind: 'payment', from_account_id: from.id, to_account_id: r.merchant_account_id, amount_cents: r.amount_cents, memo: r.note ?? `Payment to ${r.merchant_name}`, status: 'pending', needs: null, created_by: u.id, request_id: r.id }),
    ...completeStmts(c.env.DB, { id, from_account_id: from.id, to_account_id: r.merchant_account_id, amount_cents: r.amount_cents }, { held: false }),
    c.env.DB.prepare("UPDATE payment_requests SET status = 'paid', transfer_id = ?, decided_at = ? WHERE id = ?").bind(id, t, r.id),
  ]);
  await audit(c, u.id, 'request_paid', r.id, { cents: r.amount_cents });
  c.executionCtx.waitUntil(notify(c.env, r.merchant_id, { type: 'paid', title: `${u.first_name} ${u.last_name} paid ${fmt(r.amount_cents)}`, body: r.note ? `For "${r.note}".` : 'Your request was paid.', link: '/requests', email: true }));
  return c.json({ id, status: 'completed' });
});

requests.post('/:id/decline', async (c) => {
  const u = requireUser(c, ['customer']);
  const r = await load(c, c.req.param('id'));
  if (r.customer_id !== u.id) throw notFound('That request');
  const res = await c.env.DB.prepare("UPDATE payment_requests SET status = 'declined', decided_at = ? WHERE id = ? AND status = 'pending'").bind(now(), r.id).run();
  if (!res.meta.changes) throw conflict('This request was already handled.');
  await audit(c, u.id, 'request_declined', r.id);
  c.executionCtx.waitUntil(notify(c.env, r.merchant_id, { type: 'declined', title: `Request for ${fmt(r.amount_cents)} was declined`, body: `${u.first_name} ${u.last_name} declined your request.`, link: '/requests' }));
  return c.body(null, 204);
});

requests.post('/:id/cancel', async (c) => {
  const u = requireUser(c, ['merchant']);
  const r = await load(c, c.req.param('id'));
  if (r.merchant_id !== u.id) throw notFound('That request');
  const res = await c.env.DB.prepare("UPDATE payment_requests SET status = 'cancelled', decided_at = ? WHERE id = ? AND status = 'pending'").bind(now(), r.id).run();
  if (!res.meta.changes) throw conflict('This request was already handled.');
  await audit(c, u.id, 'request_cancelled', r.id);
  return c.body(null, 204);
});
