import type { Account } from '../../shared/schema';
import type { Ctx } from '../env';
import { newId } from './crypto';
import { ApiError, now } from './http';

type DB = D1Database;
export type Transfer = {
  id: string; kind: string; from_account_id: string | null; to_account_id: string | null; amount_cents: number; memo: string | null;
  status: string; needs: string | null; created_by: string; created_at: number;
};

export const fmt = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function newAccountNumber(db: DB) {
  for (;;) {
    const n = '4' + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000_000).padStart(9, '0');
    if (!(await db.prepare('SELECT 1 FROM accounts WHERE number = ?').bind(n).first())) return n;
  }
}

export async function ownAccount(c: Ctx, userId: string, id: string, label = 'That account') {
  const a = await c.env.DB.prepare("SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = 'open'").bind(id, userId).first<Account>();
  if (!a) throw new ApiError(404, 'NOT_FOUND', `${label} was not found.`);
  return a;
}

const ledger = (db: DB, transferId: string, accountId: string, signed: number, t: number) =>
  db.prepare('INSERT INTO ledger (id, transfer_id, account_id, amount_cents, balance_after, created_at) VALUES (?, ?, ?, ?, (SELECT balance_cents FROM accounts WHERE id = ?), ?)')
    .bind(newId(), transferId, accountId, signed, accountId, t);

export function insertTransfer(db: DB, t: Omit<Transfer, 'created_at'> & { request_id?: string | null; reverses_id?: string | null }, at = now()) {
  return db.prepare(
    `INSERT INTO transfers (id, kind, from_account_id, to_account_id, amount_cents, memo, status, needs, created_by, request_id, reverses_id, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(t.id, t.kind, t.from_account_id, t.to_account_id, t.amount_cents, t.memo, t.status, t.needs, t.created_by, t.request_id ?? null, t.reverses_id ?? null, at, t.status === 'completed' ? at : null);
}

// Moves the money. The settlements primary key stops a second run; the accounts CHECK stops overdrafts.
export function completeStmts(db: DB, t: Pick<Transfer, 'id' | 'from_account_id' | 'to_account_id' | 'amount_cents'>, opts: { held: boolean; decidedBy?: string }, at = now()) {
  const s: D1PreparedStatement[] = [
    db.prepare("INSERT INTO settlements (transfer_id, outcome, created_at) VALUES (?, 'completed', ?)").bind(t.id, at),
    db.prepare("UPDATE transfers SET status = 'completed', completed_at = ?, decided_by = COALESCE(?, decided_by), decided_at = CASE WHEN ? IS NULL THEN decided_at ELSE ? END WHERE id = ?")
      .bind(at, opts.decidedBy ?? null, opts.decidedBy ?? null, at, t.id),
  ];
  if (t.from_account_id) {
    s.push(db.prepare('UPDATE accounts SET balance_cents = balance_cents - ?, held_cents = held_cents - ? WHERE id = ?').bind(t.amount_cents, opts.held ? t.amount_cents : 0, t.from_account_id));
    s.push(ledger(db, t.id, t.from_account_id, -t.amount_cents, at));
  }
  if (t.to_account_id) {
    s.push(db.prepare('UPDATE accounts SET balance_cents = balance_cents + ? WHERE id = ?').bind(t.amount_cents, t.to_account_id));
    s.push(ledger(db, t.id, t.to_account_id, t.amount_cents, at));
  }
  return s;
}

export const holdStmt = (db: DB, accountId: string, cents: number) =>
  db.prepare('UPDATE accounts SET held_cents = held_cents + ? WHERE id = ?').bind(cents, accountId);

export function releaseStmts(db: DB, t: Pick<Transfer, 'id' | 'from_account_id' | 'amount_cents' | 'kind'>, status: 'declined' | 'cancelled', by: string, reason: string | null, at = now()) {
  const s = [
    db.prepare('INSERT INTO settlements (transfer_id, outcome, created_at) VALUES (?, ?, ?)').bind(t.id, status, at),
    db.prepare('UPDATE transfers SET status = ?, decided_by = ?, decided_at = ?, decline_reason = ? WHERE id = ?').bind(status, by, at, reason, t.id),
  ];
  // Pending deposits hold nothing; pending sends hold the sender's money.
  if (t.from_account_id && t.kind !== 'deposit') s.push(db.prepare('UPDATE accounts SET held_cents = held_cents - ? WHERE id = ?').bind(t.amount_cents, t.from_account_id));
  return s;
}

export async function run(db: DB, stmts: D1PreparedStatement[]) {
  try {
    return await db.batch(stmts);
  } catch (e) {
    const msg = String((e as Error).message);
    if (/CHECK constraint/i.test(msg)) throw new ApiError(409, 'INSUFFICIENT_FUNDS', 'There is not enough available money in that account.');
    if (/settlements|UNIQUE constraint failed: (ledger|transfers)/i.test(msg)) throw new ApiError(409, 'ALREADY_DONE', 'This was already handled.');
    throw e;
  }
}

export async function sentToday(db: DB, userId: string) {
  const r = await db.prepare(
    `SELECT COALESCE(SUM(t.amount_cents), 0) AS s FROM transfers t JOIN accounts a ON a.id = t.from_account_id
     WHERE a.user_id = ? AND t.kind IN ('send', 'payment') AND t.status IN ('pending', 'completed') AND t.created_at > ?`,
  ).bind(userId, now() - 86400_000).first<{ s: number }>();
  return r?.s ?? 0;
}
