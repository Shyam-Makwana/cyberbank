const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (cents: number) => usd.format(cents / 100);
export const signed = (cents: number) => (cents > 0 ? '+' : cents < 0 ? '−' : '') + usd.format(Math.abs(cents) / 100);
export const last4 = (n: string) => n.slice(-4);
export const maskNum = (n: string) => `•••• ${n.slice(-4)}`;
export const maskLast4 = (l4: string) => `•••• ${l4}`;

const d = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const dy = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const t = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const full = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const shortDate = (ms: number) => (new Date(ms).getFullYear() === new Date().getFullYear() ? d : dy).format(ms);
export const dateTime = (ms: number) => dt.format(ms);
export const fullDate = (ms: number) => full.format(ms);

export function dayLabel(ms: number) {
  const day = new Date(ms); day.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - day.getTime()) / 86400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return shortDate(ms);
}

export function ago(ms: number, now = Date.now()) {
  const m = Math.round((now - ms) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  return dy.format(ms);
}
export const timeOnly = (ms: number) => t.format(ms);

export const KIND_LABEL: Record<string, string> = { internal: 'Between accounts', send: 'Transfer', deposit: 'Deposit', withdraw: 'Withdrawal', payment: 'Payment', refund: 'Refund' };
export const ACCT_LABEL: Record<string, string> = { checking: 'Checking', savings: 'Savings', business: 'Business' };
export const acctName = (a: { kind: string; nickname: string | null; number: string }) => `${a.nickname || ACCT_LABEL[a.kind]} •••• ${a.number.slice(-4)}`;
export const phone = (p: string | null) => (p && /^\d{10}$/.test(p) ? `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}` : p ?? '');
