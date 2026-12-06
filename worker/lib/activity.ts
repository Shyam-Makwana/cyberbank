import type { Activity } from '../../shared/schema';

export const NAME = (u: string) => `CASE WHEN ${u}.business_name IS NOT NULL THEN ${u}.business_name ELSE ${u}.first_name || ' ' || ${u}.last_name END`;

export const TRANSFER_SQL = `SELECT t.*, fa.user_id AS from_user, ta.user_id AS to_user, fa.number AS from_number, ta.number AS to_number,
  fa.kind AS from_kind, ta.kind AS to_kind, ${NAME('fu')} AS from_name, ${NAME('tu')} AS to_name
  FROM transfers t
  LEFT JOIN accounts fa ON fa.id = t.from_account_id LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN users fu ON fu.id = fa.user_id LEFT JOIN users tu ON tu.id = ta.user_id`;

export type TransferRow = {
  id: string; kind: string; status: string; amount_cents: number; memo: string | null; created_at: number; completed_at: number | null;
  from_account_id: string | null; to_account_id: string | null; from_user: string | null; to_user: string | null;
  from_number: string | null; to_number: string | null; from_kind: string | null; to_kind: string | null; from_name: string | null; to_name: string | null;
  needs: string | null; decline_reason: string | null; decided_at: number | null; request_id: string | null; reverses_id: string | null; created_by: string;
};

const last4 = (n: string | null) => (n ? `...${n.slice(-4)}` : '');
const kindName = (k: string | null) => (k ? k[0].toUpperCase() + k.slice(1) : '');

// One row per transfer, signed from this user's point of view (or one account's, when filtered).
export function toActivity(t: TransferRow & { balance_after?: number | null }, userId: string, accountId?: string): Activity {
  const fromMine = t.from_user === userId, toMine = t.to_user === userId;
  let signed = 0;
  if (accountId) signed = t.to_account_id === accountId ? t.amount_cents : -t.amount_cents;
  else if (fromMine && !toMine) signed = -t.amount_cents;
  else if (toMine && !fromMine) signed = t.amount_cents;
  let counterparty: string | null;
  if (t.kind === 'deposit') counterparty = 'Deposit';
  else if (t.kind === 'withdraw') counterparty = 'Withdrawal';
  else if (fromMine && toMine) counterparty = accountId === t.from_account_id ? `To ${kindName(t.to_kind)} ${last4(t.to_number)}` : accountId === t.to_account_id ? `From ${kindName(t.from_kind)} ${last4(t.from_number)}` : `${kindName(t.from_kind)} to ${kindName(t.to_kind)}`;
  else if (t.kind === 'refund') counterparty = fromMine ? `Refund to ${t.to_name}` : 'Refund from CyberBank';
  else counterparty = fromMine ? t.to_name : t.from_name;
  return {
    id: t.id, transfer_id: t.id, kind: t.kind, status: t.status, amount_cents: t.amount_cents, signed_cents: signed, memo: t.memo,
    counterparty, account_id: accountId ?? (fromMine ? t.from_account_id : t.to_account_id) ?? '', balance_after: t.balance_after ?? null, created_at: t.created_at,
  };
}

export type ActivityFilter = { account?: string; kind?: string; status?: string; q?: string; from?: number; to?: number; before?: number; limit?: number };

export async function listActivity(db: D1Database, userId: string, f: ActivityFilter) {
  const where = ['(fa.user_id = ?1 OR ta.user_id = ?1)'];
  const args: unknown[] = [userId];
  const add = (sql: string, v: unknown) => { args.push(v); where.push(sql.replace('?', `?${args.length}`)); };
  let select = TRANSFER_SQL;
  if (f.account) {
    args.push(f.account);
    const n = args.length;
    where.push(`(t.from_account_id = ?${n} OR t.to_account_id = ?${n})`);
    select = select.replace('FROM transfers t', `, l.balance_after FROM transfers t LEFT JOIN ledger l ON l.transfer_id = t.id AND l.account_id = ?${n}`);
  }
  if (f.kind) add('t.kind = ?', f.kind);
  if (f.status) add('t.status = ?', f.status);
  if (f.from) add('t.created_at >= ?', f.from);
  if (f.to) add('t.created_at < ?', f.to);
  if (f.before) add('t.created_at < ?', f.before);
  if (f.q) {
    args.push(`%${f.q}%`);
    const n = args.length;
    where.push(`(t.memo LIKE ?${n} OR ${NAME('fu')} LIKE ?${n} OR ${NAME('tu')} LIKE ?${n})`);
  }
  const rows = await db.prepare(`${select} WHERE ${where.join(' AND ')} ORDER BY t.created_at DESC LIMIT ${Math.min(f.limit ?? 40, 200)}`).bind(...args).all<TransferRow & { balance_after?: number }>();
  return rows.results.map((r) => toActivity(r, userId, f.account));
}
