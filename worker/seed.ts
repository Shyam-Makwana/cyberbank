import type { Env } from './env';
import { hashPassword, newId } from './lib/crypto';

export const DEMO_EMAILS = {
  customer: 'alex.rivera@cyberbank.demo',
  merchant: 'maplestreet@cyberbank.demo',
  employee: 'jordan.lee@cyberbank.demo',
  manager: 'priya.shah@cyberbank.demo',
} as const;

type P = { key: string; email: string; role: string; first: string; last: string; biz?: string; city: string; state: string; accounts: [string, number][] };
const PEOPLE: P[] = [
  { key: 'bank', email: 'reserve@cyberbank.demo', role: 'system', first: 'CyberBank', last: 'Reserve', biz: 'CyberBank', city: 'Austin', state: 'TX', accounts: [['reserve', 50_000_000_00]] },
  { key: 'alex', email: DEMO_EMAILS.customer, role: 'customer', first: 'Alex', last: 'Rivera', city: 'Austin', state: 'TX', accounts: [['checking', 3_200_00], ['savings', 9_500_00]] },
  { key: 'maple', email: DEMO_EMAILS.merchant, role: 'merchant', first: 'Dana', last: 'Kim', biz: 'Maple Street Bakery', city: 'Austin', state: 'TX', accounts: [['business', 6_800_00]] },
  { key: 'jordan', email: DEMO_EMAILS.employee, role: 'employee', first: 'Jordan', last: 'Lee', city: 'Austin', state: 'TX', accounts: [] },
  { key: 'priya', email: DEMO_EMAILS.manager, role: 'manager', first: 'Priya', last: 'Shah', city: 'Austin', state: 'TX', accounts: [] },
  { key: 'sam', email: 'sam.chen@cyberbank.demo', role: 'customer', first: 'Sam', last: 'Chen', city: 'Round Rock', state: 'TX', accounts: [['checking', 5_400_00]] },
  { key: 'maria', email: 'maria.lopez@cyberbank.demo', role: 'customer', first: 'Maria', last: 'Lopez', city: 'Austin', state: 'TX', accounts: [['checking', 8_100_00]] },
  { key: 'ethan', email: 'ethan.brooks@cyberbank.demo', role: 'customer', first: 'Ethan', last: 'Brooks', city: 'San Marcos', state: 'TX', accounts: [['checking', 31_000_00], ['savings', 20_000_00]] },
  { key: 'books', email: 'cornerbooks@cyberbank.demo', role: 'merchant', first: 'Omar', last: 'Haddad', biz: 'Corner Books', city: 'Austin', state: 'TX', accounts: [['business', 2_300_00]] },
];

// Small seeded random so every reset looks the same.
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
}

export async function seedDemo(env: Env) {
  const db = env.DB;
  await wipeDemo(db);
  const t0 = Date.now();
  const D = 86400_000;
  const rand = rng(42);
  const pw = await hashPassword(`demo-${crypto.randomUUID()}`);
  const stmts: D1PreparedStatement[] = [];
  const users = new Map<string, string>();
  const acct = new Map<string, { id: string; bal: number; held: number }>();
  let n = 0;
  const number = () => `9${String(100000000 + n++ * 7919).slice(-9)}`;

  for (const p of PEOPLE) {
    const id = newId();
    users.set(p.key, id);
    stmts.push(db.prepare(
      `INSERT INTO users (id, email, password_hash, role, first_name, last_name, business_name, phone, address, city, state, zip, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    ).bind(id, p.email, pw, p.role, p.first, p.last, p.biz ?? null, `512555${String(1000 + n).slice(-4)}`, `${100 + n * 13} Congress Ave`, p.city, p.state, '78701', t0 - 120 * D, t0));
    p.accounts.forEach(([kind, cents], i) => {
      const aid = newId();
      acct.set(`${p.key}.${kind}`, { id: aid, bal: 0, held: 0 });
      stmts.push(db.prepare('INSERT INTO accounts (id, user_id, number, kind, created_at) VALUES (?, ?, ?, ?, ?)').bind(aid, id, number(), kind, t0 - (110 - i) * D));
      tx('deposit', null, `${p.key}.${kind}`, cents, 'Opening deposit', t0 - (100 - i) * D);
    });
  }

  function tx(kind: string, from: string | null, to: string | null, cents: number, memo: string, at: number, opts: { pending?: string; request?: string; by?: string } = {}) {
    const id = newId();
    const f = from ? acct.get(from)! : null, t = to ? acct.get(to)! : null;
    const creator = users.get((from ?? to)!.split('.')[0])!;
    const status = opts.pending ? 'pending' : 'completed';
    stmts.push(db.prepare(
      `INSERT INTO transfers (id, kind, from_account_id, to_account_id, amount_cents, memo, status, needs, created_by, decided_by, decided_at, request_id, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, kind, f?.id ?? null, t?.id ?? null, cents, memo, status, opts.pending ?? null, creator, opts.by ?? null, opts.by ? at + 3600_000 : null, opts.request ?? null, at, opts.pending ? null : at));
    if (opts.pending) {
      if (f) f.held += cents;
      return id;
    }
    stmts.push(db.prepare("INSERT INTO settlements (transfer_id, outcome, created_at) VALUES (?, 'completed', ?)").bind(id, at));
    if (f) { f.bal -= cents; stmts.push(db.prepare('INSERT INTO ledger (id, transfer_id, account_id, amount_cents, balance_after, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(newId(), id, f.id, -cents, f.bal, at)); }
    if (t) { t.bal += cents; stmts.push(db.prepare('INSERT INTO ledger (id, transfer_id, account_id, amount_cents, balance_after, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(newId(), id, t.id, cents, t.bal, at)); }
    return id;
  }

  // Three months of everyday life, oldest first so running balances are right.
  const cents = (lo: number, hi: number) => Math.round((lo + rand() * (hi - lo)) * 100);
  const at = (daysAgo: number, hour = 9 + Math.floor(rand() * 10)) => t0 - daysAgo * D - (24 - hour) * 3600_000 + Math.floor(rand() * 3000_000);
  const events: [number, () => void][] = [];
  for (let d = 88; d > 0; d -= 14) {
    events.push([d, () => tx('deposit', null, 'alex.checking', 2_150_00, 'Payroll, Northwind Labs', at(d, 8))]);
    events.push([d - 1, () => tx('internal', 'alex.checking', 'alex.savings', 300_00, 'Monthly savings', at(d - 1))]);
    events.push([d, () => tx('deposit', null, 'sam.checking', 1_900_00, 'Payroll, Hill Country Clinic', at(d, 8))]);
  }
  for (const d of [85, 55, 25]) {
    events.push([d, () => tx('send', 'alex.checking', 'maria.checking', 1_000_00, 'Rent share', at(d, 10))]);
    events.push([d - 2, () => tx('payment', 'ethan.checking', 'books.business', cents(40, 140), 'Book club order', at(d - 2))]);
  }
  for (let d = 80; d > 2; d -= 9) {
    events.push([d, () => tx('payment', 'alex.checking', 'maple.business', cents(8, 46), 'Coffee and pastries', at(d, 8))]);
    events.push([d - 3, () => tx('send', 'sam.checking', 'alex.checking', cents(18, 60), 'Dinner split', at(d - 3, 21))]);
    events.push([d - 4, () => tx('payment', 'sam.checking', 'maple.business', cents(12, 38), 'Birthday cake deposit', at(d - 4))]);
    events.push([d - 5, () => tx('withdraw', 'alex.checking', null, 100_00, 'Cash withdrawal', at(d - 5, 18))]);
  }
  events.push([40, () => tx('payment', 'sam.checking', 'books.business', 89_99, 'Corner Books order', at(40))]);
  events.push([39, () => tx('payment', 'sam.checking', 'books.business', 89_99, 'Corner Books order', at(39))]);
  events.push([12, () => tx('send', 'maple.business', 'maria.checking', 600_00, 'Kitchen repair', at(12))]);
  events.sort((a, b) => b[0] - a[0]).forEach(([, f]) => f());

  // Things waiting for someone, so every role has work to try.
  tx('send', 'alex.checking', 'sam.checking', 1_250_00, 'Concert tickets for the group', t0 - 3 * 3600_000, { pending: 'employee' });
  tx('send', 'sam.checking', 'maria.checking', 2_400_00, 'Car repair loan', t0 - 5 * 3600_000, { pending: 'employee' });
  tx('deposit', null, 'maria.checking', 3_500_00, 'Mobile check deposit', t0 - 2 * 3600_000, { pending: 'employee' });
  tx('send', 'ethan.checking', 'books.business', 12_500_00, 'Rare book collection', t0 - 26 * 3600_000, { pending: 'manager' });
  const r1 = newId(), r2 = newId();
  stmts.push(db.prepare("INSERT INTO payment_requests (id, merchant_id, merchant_account_id, customer_id, amount_cents, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)")
    .bind(r1, users.get('maple'), acct.get('maple.business')!.id, users.get('alex'), 64_50, 'Catering order for Friday', t0 - 20 * 3600_000));
  stmts.push(db.prepare("INSERT INTO payment_requests (id, merchant_id, merchant_account_id, customer_id, amount_cents, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)")
    .bind(r2, users.get('maple'), acct.get('maple.business')!.id, users.get('sam'), 38_00, 'Birthday cake balance', t0 - 30 * 3600_000));

  for (const a of acct.values()) stmts.push(db.prepare('UPDATE accounts SET balance_cents = ?, held_cents = ? WHERE id = ?').bind(a.bal, a.held, a.id));
  for (const [p, a] of [['alex', 'sam.checking'], ['alex', 'maria.checking'], ['sam', 'alex.checking']]) {
    stmts.push(db.prepare('INSERT INTO payees (id, user_id, account_id, created_at) VALUES (?, ?, ?, ?)').bind(newId(), users.get(p), acct.get(a)!.id, t0 - 60 * D));
  }
  const note = (who: string, type: string, title: string, body: string, link: string, ago: number, read = false) =>
    stmts.push(db.prepare('INSERT INTO notifications (id, user_id, type, title, body, link, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(newId(), users.get(who), type, title, body, link, read ? t0 - ago + 60_000 : null, t0 - ago));
  note('alex', 'request', 'Maple Street Bakery asked you to pay $64.50', '"Catering order for Friday"', '/requests', 20 * 3600_000);
  note('alex', 'pending', 'Your transfer is waiting for approval', 'Transfers over $1,000 are checked by our team, usually within a few hours.', '/activity', 3 * 3600_000, true);
  note('maple', 'paid', 'Alex Rivera paid $23.40', 'Coffee and pastries.', '/activity', 5 * D, true);
  stmts.push(db.prepare('INSERT INTO audit (id, actor_id, action, target, created_at) VALUES (?, ?, ?, ?, ?)').bind(newId(), users.get('jordan'), 'approval_approved', null, t0 - 25 * D));
  stmts.push(db.prepare('INSERT INTO audit (id, actor_id, action, target, created_at) VALUES (?, ?, ?, ?, ?)').bind(newId(), users.get('priya'), 'user_unfrozen', users.get('ethan'), t0 - 9 * D));
  stmts.push(db.prepare('INSERT INTO audit (id, actor_id, action, target, created_at) VALUES (?, ?, ?, ?, ?)').bind(newId(), users.get('sam'), 'dispute_opened', null, t0 - 2 * D));

  for (let i = 0; i < stmts.length; i += 90) await db.batch(stmts.slice(i, i + 90));
  // The duplicate Corner Books charge is disputed; added last so the transfer exists.
  const dup = await db.prepare("SELECT t.id FROM transfers t JOIN accounts a ON a.id = t.from_account_id WHERE a.user_id = ? AND t.memo = 'Corner Books order' ORDER BY t.created_at DESC LIMIT 1").bind(users.get('sam')).first<{ id: string }>();
  if (dup) await db.prepare("INSERT INTO disputes (id, transfer_id, user_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)").bind(newId(), dup.id, users.get('sam'), 'I was charged twice for the same order. The second charge is a duplicate.', t0 - 2 * D).run();
}

async function wipeDemo(db: D1Database) {
  const U = 'SELECT id FROM users WHERE is_demo = 1';
  const A = `SELECT id FROM accounts WHERE user_id IN (${U})`;
  const T = `SELECT id FROM transfers WHERE from_account_id IN (${A}) OR to_account_id IN (${A})`;
  await db.batch([
    db.prepare(`DELETE FROM notifications WHERE user_id IN (${U})`),
    db.prepare(`DELETE FROM payees WHERE user_id IN (${U})`),
    db.prepare(`DELETE FROM disputes WHERE user_id IN (${U})`),
    db.prepare(`DELETE FROM payment_requests WHERE customer_id IN (${U}) OR merchant_id IN (${U})`),
    db.prepare(`DELETE FROM ledger WHERE account_id IN (${A})`),
    db.prepare(`DELETE FROM settlements WHERE transfer_id IN (${T})`),
    db.prepare(`DELETE FROM transfers WHERE from_account_id IN (${A}) OR to_account_id IN (${A})`),
    db.prepare(`DELETE FROM sessions WHERE user_id IN (${U})`),
    db.prepare(`DELETE FROM codes WHERE user_id IN (${U})`),
    db.prepare(`DELETE FROM audit WHERE actor_id IN (${U})`),
    db.prepare(`DELETE FROM accounts WHERE user_id IN (${U})`),
    db.prepare('DELETE FROM users WHERE is_demo = 1'),
  ]);
}

export async function ensureDemo(env: Env) {
  const r = await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(DEMO_EMAILS.customer).first();
  if (!r) await seedDemo(env);
}

// The account the bank pays refunds from when the recipient no longer has the money.
export async function reserveAccount(env: Env, isDemo: number) {
  const r = await env.DB.prepare("SELECT a.id FROM accounts a JOIN users u ON u.id = a.user_id WHERE u.role = 'system' AND u.is_demo = ? AND a.kind = 'reserve'").bind(isDemo).first<{ id: string }>();
  if (r) return r.id;
  const uid = newId(), aid = newId(), t = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id, email, password_hash, role, first_name, last_name, business_name, is_demo, created_at, updated_at) VALUES (?, ?, 'x', 'system', 'CyberBank', 'Reserve', 'CyberBank', ?, ?, ?)").bind(uid, `reserve-${isDemo}@cyberbank.internal`, isDemo, t, t),
    env.DB.prepare("INSERT INTO accounts (id, user_id, number, kind, balance_cents, created_at) VALUES (?, ?, ?, 'reserve', ?, ?)").bind(aid, uid, `1${String(t).slice(-9)}`, 100_000_000_00, t),
  ]);
  return aid;
}
