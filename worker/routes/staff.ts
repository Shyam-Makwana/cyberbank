import { Hono } from 'hono';
import { decideSchema, reasonSchema, resolveSchema } from '../../shared/schema';
import type { App, Ctx, SessionUser } from '../env';
import { audit, requireUser } from '../lib/auth';
import { newId } from '../lib/crypto';
import { ApiError, body, conflict, forbidden, notFound, now } from '../lib/http';
import { listActivity, NAME, TRANSFER_SQL, type TransferRow } from '../lib/activity';
import { completeStmts, fmt, insertTransfer, releaseStmts, run } from '../lib/money';
import { notify } from '../lib/notify';
import { reserveAccount } from '../seed';

export const staff = new Hono<App>();
const staffUser = (c: Ctx) => requireUser(c, ['employee', 'manager']);
// Staff only ever see people from their own world: demo staff see demo customers, never real ones.
const SAME_WORLD = '(COALESCE(fu.is_demo, tu.is_demo) = ?)';
const canApprove = (u: SessionUser, needs: string | null) => u.role === 'manager' || needs !== 'manager';

staff.get('/overview', async (c) => {
  const u = staffUser(c);
  const [approvals, disputes, frozen, today] = await Promise.all([
    c.env.DB.prepare(`SELECT t.needs, COUNT(*) AS n FROM transfers t LEFT JOIN accounts fa ON fa.id = t.from_account_id LEFT JOIN accounts ta ON ta.id = t.to_account_id LEFT JOIN users fu ON fu.id = fa.user_id LEFT JOIN users tu ON tu.id = ta.user_id WHERE t.status = 'pending' AND t.needs IS NOT NULL AND ${SAME_WORLD} GROUP BY t.needs`).bind(u.is_demo).all<{ needs: string; n: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM disputes d JOIN users x ON x.id = d.user_id WHERE d.status = 'open' AND x.is_demo = ?").bind(u.is_demo).first<{ n: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE status = 'frozen' AND is_demo = ?").bind(u.is_demo).first<{ n: number }>(),
    c.env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(t.amount_cents), 0) AS cents FROM transfers t LEFT JOIN accounts fa ON fa.id = t.from_account_id LEFT JOIN accounts ta ON ta.id = t.to_account_id LEFT JOIN users fu ON fu.id = fa.user_id LEFT JOIN users tu ON tu.id = ta.user_id WHERE t.status = 'completed' AND t.completed_at > ? AND ${SAME_WORLD}`).bind(now() - 86400_000, u.is_demo).first<{ n: number; cents: number }>(),
  ]);
  const by = Object.fromEntries(approvals.results.map((r) => [r.needs, r.n]));
  return c.json({ approvals_employee: by.employee ?? 0, approvals_manager: by.manager ?? 0, disputes_open: disputes?.n ?? 0, frozen: frozen?.n ?? 0, today_count: today?.n ?? 0, today_cents: today?.cents ?? 0 });
});

staff.get('/approvals', async (c) => {
  const u = staffUser(c);
  const r = await c.env.DB.prepare(
    `${TRANSFER_SQL.replace('FROM transfers t', ', fa.balance_cents - fa.held_cents AS from_available FROM transfers t')}
     WHERE t.status = 'pending' AND t.needs IS NOT NULL AND ${SAME_WORLD} ORDER BY t.created_at`,
  ).bind(u.is_demo).all<TransferRow>();
  return c.json({ items: r.results.map((t) => ({ ...t, can_approve: canApprove(u, t.needs) })) });
});

async function pending(c: Ctx, u: SessionUser) {
  const t = await c.env.DB.prepare(`${TRANSFER_SQL} WHERE t.id = ? AND ${SAME_WORLD}`).bind(c.req.param('id'), u.is_demo).first<TransferRow>();
  if (!t) throw notFound('That transaction');
  if (t.status !== 'pending') throw conflict('This was already handled.');
  if (!canApprove(u, t.needs)) throw new ApiError(403, 'FORBIDDEN', 'Transfers over $10,000 need a manager.');
  return t;
}

staff.post('/approvals/:id/approve', async (c) => {
  const u = staffUser(c);
  const t = await pending(c, u);
  await body(c, decideSchema);
  await run(c.env.DB, completeStmts(c.env.DB, t, { held: t.kind !== 'deposit', decidedBy: u.id }));
  await audit(c, u.id, 'approval_approved', t.id, { cents: t.amount_cents });
  const sender = t.from_user ?? t.to_user!;
  c.executionCtx.waitUntil(notify(c.env, sender, { type: 'approved', title: `${t.kind === 'deposit' ? 'Deposit' : 'Transfer'} of ${fmt(t.amount_cents)} approved`, body: t.kind === 'deposit' ? 'The money is now in your account.' : `Your transfer to ${t.to_name} is complete.`, link: `/activity/${t.id}`, email: true }));
  if (t.kind === 'send' && t.to_user) c.executionCtx.waitUntil(notify(c.env, t.to_user, { type: 'received', title: `You received ${fmt(t.amount_cents)}`, body: `${t.from_name} sent you ${fmt(t.amount_cents)}.`, link: `/activity/${t.id}`, email: true }));
  return c.body(null, 204);
});

staff.post('/approvals/:id/decline', async (c) => {
  const u = staffUser(c);
  const t = await pending(c, u);
  const d = await body(c, reasonSchema);
  await run(c.env.DB, releaseStmts(c.env.DB, t, 'declined', u.id, d.reason));
  await audit(c, u.id, 'approval_declined', t.id, { reason: d.reason });
  c.executionCtx.waitUntil(notify(c.env, t.from_user ?? t.to_user!, { type: 'declined', title: `${t.kind === 'deposit' ? 'Deposit' : 'Transfer'} of ${fmt(t.amount_cents)} declined`, body: `The bank said: ${d.reason}${t.kind === 'deposit' ? '' : ' Your money is available again.'}`, link: `/activity/${t.id}`, email: true }));
  return c.body(null, 204);
});

staff.get('/disputes', async (c) => {
  const u = staffUser(c);
  const r = await c.env.DB.prepare(
    `SELECT d.*, ${NAME('x')} AS customer_name, t.amount_cents, t.kind, t.memo, t.completed_at, ${NAME('tu')} AS to_name
     FROM disputes d JOIN users x ON x.id = d.user_id JOIN transfers t ON t.id = d.transfer_id
     LEFT JOIN accounts ta ON ta.id = t.to_account_id LEFT JOIN users tu ON tu.id = ta.user_id
     WHERE x.is_demo = ? ORDER BY CASE d.status WHEN 'open' THEN 0 ELSE 1 END, d.created_at DESC LIMIT 100`,
  ).bind(u.is_demo).all();
  return c.json({ items: r.results });
});

staff.post('/disputes/:id/resolve', async (c) => {
  const u = staffUser(c);
  const d = await body(c, resolveSchema);
  const dis = await c.env.DB.prepare('SELECT d.*, x.is_demo FROM disputes d JOIN users x ON x.id = d.user_id WHERE d.id = ?').bind(c.req.param('id'))
    .first<{ id: string; transfer_id: string; user_id: string; status: string; is_demo: number }>();
  if (!dis || dis.is_demo !== u.is_demo) throw notFound('That dispute');
  if (dis.status !== 'open') throw conflict('This dispute was already resolved.');
  const t = await c.env.DB.prepare(`${TRANSFER_SQL} WHERE t.id = ?`).bind(dis.transfer_id).first<TransferRow>();
  if (!t) throw notFound('That transaction');
  const at = now();
  const close = c.env.DB.prepare('UPDATE disputes SET status = ?, resolution_note = ?, decided_by = ?, decided_at = ?, refund_id = ? WHERE id = ?');
  if (d.outcome === 'denied') {
    const r = await close.bind('denied', d.note, u.id, at, null, dis.id).run();
    if (!r.meta.changes) throw conflict('This dispute was already resolved.');
  } else {
    // Take the money back from the recipient if they still have it; otherwise the bank covers it.
    const recv = t.to_account_id ? await c.env.DB.prepare("SELECT balance_cents - held_cents AS avail, status FROM accounts WHERE id = ?").bind(t.to_account_id).first<{ avail: number; status: string }>() : null;
    const source = recv && recv.status === 'open' && recv.avail >= t.amount_cents ? t.to_account_id! : await reserveAccount(c.env, u.is_demo);
    const back = await c.env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND status = 'open' UNION ALL SELECT id FROM accounts WHERE user_id = ? AND status = 'open' LIMIT 1").bind(t.from_account_id, dis.user_id).first<{ id: string }>();
    if (!back) throw conflict('The customer has no open account to refund into.');
    const id = newId();
    await run(c.env.DB, [
      insertTransfer(c.env.DB, { id, kind: 'refund', from_account_id: source, to_account_id: back.id, amount_cents: t.amount_cents, memo: `Refund: ${t.memo ?? 'disputed payment'}`, status: 'pending', needs: null, created_by: u.id, reverses_id: t.id }, at),
      ...completeStmts(c.env.DB, { id, from_account_id: source, to_account_id: back.id, amount_cents: t.amount_cents }, { held: false, decidedBy: u.id }, at),
      close.bind('refunded', d.note, u.id, at, id, dis.id),
    ]);
  }
  await audit(c, u.id, `dispute_${d.outcome}`, dis.id, { note: d.note });
  c.executionCtx.waitUntil(notify(c.env, dis.user_id, { type: 'dispute', title: d.outcome === 'refunded' ? `We refunded ${fmt(t.amount_cents)}` : 'Your dispute was reviewed', body: d.note, link: `/activity/${t.id}`, email: true }));
  return c.body(null, 204);
});

staff.get('/customers', async (c) => {
  const u = staffUser(c);
  const q = (c.req.query('q') ?? '').trim().slice(0, 60);
  const like = `%${q}%`;
  const r = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.role, u.status, ${NAME('u')} AS name, u.city, u.state, u.created_at,
       (SELECT COALESCE(SUM(balance_cents), 0) FROM accounts a WHERE a.user_id = u.id AND a.status = 'open') AS total_cents
     FROM users u WHERE u.role IN ('customer', 'merchant') AND u.is_demo = ?1
       AND (?2 = '' OR u.email LIKE ?3 OR ${NAME('u')} LIKE ?3 OR EXISTS (SELECT 1 FROM accounts a WHERE a.user_id = u.id AND a.number LIKE ?3))
     ORDER BY u.created_at DESC LIMIT 50`,
  ).bind(u.is_demo, q, like).all();
  return c.json({ items: r.results });
});

async function customer(c: Ctx, u: SessionUser) {
  const x = await c.env.DB.prepare(`SELECT u.id, u.email, u.role, u.status, u.first_name, u.last_name, u.business_name, u.phone, u.address, u.city, u.state, u.zip, u.created_at, u.is_demo, u.locked_until
    FROM users u WHERE u.id = ? AND u.role IN ('customer', 'merchant')`).bind(c.req.param('id')).first<{ id: string; is_demo: number; status: string }>();
  if (!x || x.is_demo !== u.is_demo) throw notFound('That customer');
  return x;
}

staff.get('/customers/:id', async (c) => {
  const u = staffUser(c);
  const x = await customer(c, u);
  const [accts, activity] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY status, created_at').bind(x.id).all(),
    listActivity(c.env.DB, x.id, { limit: 25 }),
  ]);
  return c.json({ ...x, accounts: accts.results, activity });
});

staff.post('/customers/:id/freeze', async (c) => {
  const u = requireUser(c, ['manager']);
  const x = await customer(c, u);
  const d = await body(c, reasonSchema);
  if (x.status === 'frozen') throw conflict('Already on hold.');
  await c.env.DB.prepare("UPDATE users SET status = 'frozen', updated_at = ? WHERE id = ?").bind(now(), x.id).run();
  await audit(c, u.id, 'user_frozen', x.id, { reason: d.reason });
  c.executionCtx.waitUntil(notify(c.env, x.id, { type: 'security', title: 'Your profile is on hold', body: `You can still sign in and see your accounts, but you cannot move money for now. Reason: ${d.reason}`, email: true }));
  return c.body(null, 204);
});

staff.post('/customers/:id/unfreeze', async (c) => {
  const u = requireUser(c, ['manager']);
  const x = await customer(c, u);
  if (x.status !== 'frozen') throw conflict('This customer is not on hold.');
  await c.env.DB.prepare("UPDATE users SET status = 'active', updated_at = ? WHERE id = ?").bind(now(), x.id).run();
  await audit(c, u.id, 'user_unfrozen', x.id);
  c.executionCtx.waitUntil(notify(c.env, x.id, { type: 'security', title: 'Your profile is active again', body: 'You can move money again.', email: true }));
  return c.body(null, 204);
});

staff.get('/audit', async (c) => {
  const u = requireUser(c, ['manager']);
  if (u.role !== 'manager') throw forbidden();
  const r = await c.env.DB.prepare(
    `SELECT a.id, a.action, a.target, a.detail, a.created_at, ${NAME('x')} AS actor_name, x.role AS actor_role
     FROM audit a JOIN users x ON x.id = a.actor_id WHERE x.is_demo = ? ORDER BY a.created_at DESC LIMIT 150`,
  ).bind(u.is_demo).all();
  return c.json({ items: r.results });
});
