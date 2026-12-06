import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Activity } from '../../shared/schema';
import { api, ApiError } from '../lib/api';
import { dayLabel, KIND_LABEL, money, shortDate, signed, timeOnly } from '../lib/format';
import { Icon, type IconName } from './Icon';

export const Spinner = () => <span className="spinner" aria-hidden="true" />;

export function Button({ busy, children, className = 'btn btn-primary', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return <button className={className} disabled={busy || p.disabled} aria-busy={busy || undefined} {...p}>{busy ? <Spinner /> : null}{children}</button>;
}

export function Field({ label, error, hint, id, children }: { label: string; error?: string; hint?: ReactNode; id: string; children: ReactNode }) {
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="err" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

export function FormError({ msg }: { msg: string | null }) {
  return msg ? <div className="alert alert-err" role="alert"><Icon name="info" /><span>{msg}</span></div> : null;
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not(.icon-btn)')?.focus();
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`dialog${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dlg-title">
        <div className="dialog-head"><h2 id="dlg-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon = 'list', title, text, children }: { icon?: IconName; title: string; text?: string; children?: ReactNode }) {
  return <div className="empty"><span className="empty-ic"><Icon name={icon} /></span><p className="empty-t">{title}</p>{text && <p className="muted">{text}</p>}{children}</div>;
}

export function Skel({ h = 16, w = '100%', r }: { h?: number; w?: string | number; r?: number }) {
  return <div className="skel" style={{ height: h, width: w, borderRadius: r }} />;
}
export const ListSkel = ({ n = 5 }: { n?: number }) => <div className="panel" aria-busy="true" aria-label="Loading">{Array.from({ length: n }, (_, i) => <div key={i} className="row-skel"><Skel h={36} w={36} r={10} /><div style={{ flex: 1 }}><Skel h={14} w="45%" /><Skel h={12} w="25%" /></div><Skel h={14} w={70} /></div>)}</div>;

export function PageHead({ title, sub, back, children }: { title: string; sub?: ReactNode; back?: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {back && <Link to={back} className="back"><Icon name="back" />Back</Link>}
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

const STATUS: Record<string, [string, string]> = {
  pending: ['Waiting for approval', 'b-brass'], completed: ['Completed', 'b-note'], declined: ['Declined', 'b-red'], cancelled: ['Cancelled', ''],
  paid: ['Paid', 'b-note'], open: ['Open', 'b-brass'], refunded: ['Refunded', 'b-note'], denied: ['Not refunded', ''], active: ['Active', 'b-note'], frozen: ['On hold', 'b-red'],
};
export function Badge({ status, label }: { status: string; label?: string }) {
  const [l, c] = STATUS[status] ?? [status, ''];
  return <span className={`badge ${c}`}>{label ?? l}</span>;
}

const KIND_IC: Record<string, IconName> = { internal: 'swap', send: 'send', deposit: 'down', withdraw: 'up', payment: 'store', refund: 'back' };

export function ActivityRow({ a, showBalance, staff }: { a: Activity; showBalance?: boolean; staff?: boolean }) {
  const muted = a.status === 'declined' || a.status === 'cancelled';
  const Tag = (staff ? 'div' : Link) as React.ElementType;
  return (
    <Tag to={`/activity/${a.transfer_id}`} className={`act${muted ? ' act-muted' : ''}`}>
      <span className={`act-ic k-${a.kind}`}><Icon name={a.kind === 'payment' && a.signed_cents > 0 ? 'user' : KIND_IC[a.kind] ?? 'list'} /></span>
      <span className="act-main">
        <span className="act-name">{a.counterparty ?? KIND_LABEL[a.kind]}</span>
        <span className="act-sub">{a.status !== 'completed' ? <Badge status={a.status} /> : ['deposit', 'withdraw'].includes(a.kind) ? a.memo ?? KIND_LABEL[a.kind] : <>{KIND_LABEL[a.kind]}{a.memo ? ` · ${a.memo}` : ''}</>}</span>
      </span>
      <span className="act-amt">
        <span className={`num amt${a.signed_cents > 0 ? ' in' : ''}${muted ? ' strike' : ''}`}>{a.signed_cents === 0 ? money(a.amount_cents) : signed(a.signed_cents)}</span>
        <span className="act-sub num">{showBalance && a.balance_after !== null ? money(a.balance_after) : staff ? shortDate(a.created_at) : timeOnly(a.created_at)}</span>
      </span>
    </Tag>
  );
}

// Groups rows under Today, Yesterday, then dates.
export function ActivityList({ items, showBalance }: { items: Activity[]; showBalance?: boolean }) {
  const groups: [string, Activity[]][] = [];
  for (const a of items) {
    const k = dayLabel(a.created_at);
    if (groups.length && groups[groups.length - 1][0] === k) groups[groups.length - 1][1].push(a);
    else groups.push([k, [a]]);
  }
  return (
    <div className="act-list">
      {groups.map(([day, rows]) => (
        <section key={day} aria-label={day}>
          <h3 className="day">{day}</h3>
          <div className="panel">{rows.map((a) => <ActivityRow key={a.id} a={a} showBalance={showBalance} />)}</div>
        </section>
      ))}
    </div>
  );
}

type Code = { challenge: string; sent_to: string; demo_code?: string };

// Asks for the 6 digit code before a sensitive action. Resolves with what the API needs.
export function CodeDialog({ purpose, title, what, onDone, onClose, newEmail }: {
  purpose: 'send' | 'pay' | 'password' | 'email'; title: string; what: string; newEmail?: string;
  onDone: (c: { challenge: string; code: string }) => Promise<void>; onClose: () => void;
}) {
  const [c, setC] = useState<Code | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ask = () => api<Code>('/me/code', { purpose, new_email: newEmail }).then((r) => { setC(r); setErr(null); setCode(''); }).catch((e: ApiError) => setErr(e.fields.next ?? e.message));
  useEffect(() => { ask(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!c) return;
    if (!/^\d{6}$/.test(code.trim())) return setErr('Enter the 6 digit code');
    setBusy(true); setErr(null);
    try { await onDone({ challenge: c.challenge, code: code.trim() }); }
    catch (e) { const x = e as ApiError; setErr(x.fields.code ?? x.message); if (x.code === 'CODE_EXPIRED') setC(null); }
    finally { setBusy(false); }
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="stack" noValidate>
        <p>{what}</p>
        {c ? <p className="muted">We sent a 6 digit code to <strong>{c.sent_to}</strong>. It works for 10 minutes.</p> : !err && <Skel h={18} w="70%" />}
        {c?.demo_code && <DemoCode code={c.demo_code} />}
        <Field id="code" label="Code" error={err ?? undefined}>
          <input id="code" className="input code-input num" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} aria-invalid={!!err} />
        </Field>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={ask}>Send a new code</button>
          <Button busy={busy} disabled={!c}>Confirm</Button>
        </div>
      </form>
    </Dialog>
  );
}

export const DemoCode = ({ code }: { code: string }) => (
  <div className="alert alert-info"><Icon name="info" /><span>Demo accounts do not get email. Your code is <strong className="num">{code}</strong>.</span></div>
);

// The banknote line pattern behind balances: two interfering sine families.
export function Guilloche() {
  const lines: string[] = [];
  for (let k = 0; k < 14; k++) {
    let d = '';
    for (let x = 0; x <= 400; x += 8) {
      const y = 60 + Math.sin(x / 38 + k * 0.45) * (18 + k * 1.6) + Math.sin(x / 15 - k) * 4;
      d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
    }
    lines.push(d);
  }
  return (
    <svg className="guilloche" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      {lines.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
