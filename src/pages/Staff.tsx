import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Activity } from '../../shared/schema';
import { Icon, type IconName } from '../components/Icon';
import { ActivityRow, Badge, Button, Dialog, Empty, Field, FormError, ListSkel, PageHead, Skel } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { ACCT_LABEL, ago, dateTime, KIND_LABEL, maskNum, money, phone, shortDate } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';

const STAFF = ['employee', 'manager'] as const;

type Overview = { approvals_employee: number; approvals_manager: number; disputes_open: number; frozen: number; today_count: number; today_cents: number };

export function StaffHome() {
  const user = useRequire([...STAFF]);
  const [o, setO] = useState<Overview | null>(null);
  useEffect(() => { if (user) api<Overview>('/staff/overview').then(setO).catch(() => {}); }, [user]);
  if (!user) return null;
  const mine = o ? (user.role === 'manager' ? o.approvals_employee + o.approvals_manager : o.approvals_employee) : 0;
  const tiles: [string, string, string, IconName, boolean][] = o ? [
    ['/staff/approvals', String(mine), mine === 1 ? 'transfer you can approve' : 'transfers you can approve', 'check', mine > 0],
    ['/staff/disputes', String(o.disputes_open), o.disputes_open === 1 ? 'open dispute' : 'open disputes', 'flag', o.disputes_open > 0],
    ['/staff/customers', String(o.frozen), o.frozen === 1 ? 'profile on hold' : 'profiles on hold', 'lock', false],
    ['/staff/customers', money(o.today_cents), o.today_count ? `moved today in ${o.today_count} ${o.today_count === 1 ? 'transfer' : 'transfers'}` : 'moved today', 'swap', false],
  ] : [];
  return (
    <div className="wrap page">
      <PageHead title={`Hello, ${user.first_name}`} sub={user.role === 'manager' ? 'You can approve any transfer, put profiles on hold, and read the audit log.' : 'You can approve transfers up to $10,000 and settle disputes.'} />
      <div className="tiles">
        {o ? tiles.map(([to, n, label, ic, hot]) => (
          <Link key={label} to={to} className={`tile${hot ? ' hot' : ''}`}><span className="tile-ic"><Icon name={ic} /></span><span className="tile-n num">{n}</span><span className="muted">{label}</span></Link>
        )) : [0, 1, 2, 3].map((i) => <Skel key={i} h={128} r={14} />)}
      </div>
      {o && user.role === 'employee' && o.approvals_manager > 0 && <p className="muted small" style={{ marginTop: 16 }}>{o.approvals_manager} more over $10,000 {o.approvals_manager === 1 ? 'is' : 'are'} waiting for a manager.</p>}
    </div>
  );
}

type Approval = { id: string; kind: string; amount_cents: number; memo: string | null; created_at: number; needs: string; from_name: string | null; to_name: string | null; from_number: string | null; to_number: string | null; from_available: number | null; can_approve: boolean };

export function Approvals() {
  const user = useRequire([...STAFF]);
  const { toast } = useSession();
  const [items, setItems] = useState<Approval[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [decline, setDecline] = useState<Approval | null>(null);
  const load = () => api<{ items: Approval[] }>('/staff/approvals').then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  const approve = async (t: Approval) => {
    setBusy(t.id);
    try { await api(`/staff/approvals/${t.id}/approve`, {}); toast(`Approved ${money(t.amount_cents)}. We told the customer.`); load(); } catch (e) { toast((e as ApiError).message); load(); } finally { setBusy(null); }
  };
  return (
    <div className="wrap page">
      <PageHead title="Approvals" sub="Oldest first. Transfers over $1,000 and check deposits over $2,000 wait here. Over $10,000 needs a manager." />
      {items === null ? <ListSkel n={3} /> : !items.length ? <Empty icon="check" title="Nothing to approve" text="New transfers over $1,000 will show up here." /> : (
        <div className="cards">
          {items.map((t) => (
            <article key={t.id} className="panel pad appr">
              <div className="row between wrap-row">
                <div><span className="muted small">{KIND_LABEL[t.kind]} {'·'} {ago(t.created_at)}</span><div className="appr-amt num">{money(t.amount_cents)}</div></div>
                <span className={`badge ${t.needs === 'manager' ? 'b-red' : 'b-brass'}`}>{t.needs === 'manager' ? 'Needs a manager' : t.can_approve ? 'You can approve' : 'Needs an employee'}</span>
              </div>
              <dl className="facts compact">
                {t.from_name && <div><dt>From</dt><dd>{t.from_name} <span className="muted num">{maskNum(t.from_number ?? '')}</span></dd></div>}
                {t.to_name && <div><dt>To</dt><dd>{t.to_name} <span className="muted num">{maskNum(t.to_number ?? '')}</span></dd></div>}
                {t.memo && <div><dt>Note</dt><dd>{t.memo}</dd></div>}
                {t.from_available !== null && <div><dt>Sender has</dt><dd className="num">{money(t.from_available)} available after the hold</dd></div>}
              </dl>
              {t.can_approve ? (
                <div className="actions">
                  <button className="btn btn-ghost" onClick={() => setDecline(t)} disabled={!!busy}>Decline</button>
                  <Button busy={busy === t.id} disabled={!!busy} onClick={() => approve(t)}>Approve</Button>
                </div>
              ) : <p className="muted small">Only a manager can decide this one.</p>}
            </article>
          ))}
        </div>
      )}
      {decline && <ReasonDialog title={`Decline ${money(decline.amount_cents)}?`} label="Reason for the customer" hint="They see this. For example: We could not confirm this with you." action="Decline"
        onClose={() => setDecline(null)} onSubmit={async (reason) => { await api(`/staff/approvals/${decline.id}/decline`, { reason }); setDecline(null); toast('Declined. The hold is released.'); load(); }} />}
    </div>
  );
}

function ReasonDialog({ title, label, hint, action, onClose, onSubmit, intro }: { title: string; label: string; hint: string; action: string; intro?: string; onClose: () => void; onSubmit: (r: string) => Promise<void> }) {
  const f = useForm({ reason: '' });
  return (
    <Dialog title={title} onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(() => onSubmit(f.v.reason)); }}>
        {intro && <p>{intro}</p>}
        <FormError msg={f.err} />
        <Field id="reason" label={label} error={f.errs.reason} hint={hint}><textarea className="input" rows={3} maxLength={300} {...f.bind('reason')} /></Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy} className="btn btn-danger">{action}</Button></div>
      </form>
    </Dialog>
  );
}

type Dispute = { id: string; transfer_id: string; reason: string; status: string; resolution_note: string | null; created_at: number; decided_at: number | null; customer_name: string; amount_cents: number; kind: string; memo: string | null; completed_at: number; to_name: string };

export function Disputes() {
  const user = useRequire([...STAFF]);
  const { toast } = useSession();
  const [items, setItems] = useState<Dispute[] | null>(null);
  const [open, setOpen] = useState<Dispute | null>(null);
  const load = () => api<{ items: Dispute[] }>('/staff/disputes').then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  return (
    <div className="wrap page">
      <PageHead title="Disputes" sub="Customers can dispute payments from the last 60 days. A refund comes from the person paid, or from the bank if they no longer have it." />
      {items === null ? <ListSkel n={3} /> : !items.length ? <Empty icon="flag" title="No disputes" text="When a customer disputes a payment, it shows up here." /> : (
        <div className="cards">
          {items.map((d) => (
            <article key={d.id} className="panel pad appr">
              <div className="row between wrap-row">
                <div><span className="muted small">{d.customer_name} {'·'} {ago(d.created_at)}</span><div className="appr-amt num">{money(d.amount_cents)}</div></div>
                <Badge status={d.status} />
              </div>
              <dl className="facts compact">
                <div><dt>Paid to</dt><dd>{d.to_name}</dd></div>
                <div><dt>Payment</dt><dd>{d.memo ?? KIND_LABEL[d.kind]}, {shortDate(d.completed_at)}</dd></div>
                <div><dt>Customer says</dt><dd>"{d.reason}"</dd></div>
                {d.resolution_note && <div><dt>Answer</dt><dd>{d.resolution_note}</dd></div>}
              </dl>
              {d.status === 'open' && <div className="actions"><button className="btn btn-primary" onClick={() => setOpen(d)}>Review</button></div>}
            </article>
          ))}
        </div>
      )}
      {open && <Resolve d={open} onClose={() => setOpen(null)} onDone={(o) => { setOpen(null); toast(o === 'refunded' ? `Refunded ${money(open.amount_cents)}.` : 'Dispute closed without a refund.'); load(); }} />}
    </div>
  );
}

function Resolve({ d, onClose, onDone }: { d: Dispute; onClose: () => void; onDone: (o: string) => void }) {
  const f = useForm({ outcome: 'refunded', note: '' });
  return (
    <Dialog title={`Dispute from ${d.customer_name}`} onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api(`/staff/disputes/${d.id}/resolve`, f.v); onDone(f.v.outcome); }); }}>
        <p>{money(d.amount_cents)} to {d.to_name}. "{d.reason}"</p>
        <fieldset className="seg-field"><legend>Decision</legend>
          <div className="seg">{[['refunded', `Refund ${money(d.amount_cents)}`], ['denied', 'No refund']].map(([k, l]) => <label key={k} className={f.v.outcome === k ? 'on' : ''}><input type="radio" name="outcome" checked={f.v.outcome === k} onChange={() => f.setV((o) => ({ ...o, outcome: k }))} />{l}</label>)}</div>
        </fieldset>
        <FormError msg={f.err} />
        <Field id="note" label="Note for the customer" error={f.errs.note} hint="They see this in their activity and by email."><textarea className="input" rows={3} maxLength={300} {...f.bind('note')} /></Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>{f.v.outcome === 'refunded' ? 'Refund' : 'Close without refund'}</Button></div>
      </form>
    </Dialog>
  );
}

type Cust = { id: string; email: string; role: string; status: string; name: string; city: string | null; state: string | null; created_at: number; total_cents: number };

export function Customers() {
  const user = useRequire([...STAFF]);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Cust[] | null>(null);
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => api<{ items: Cust[] }>(`/staff/customers?q=${encodeURIComponent(q.trim())}`).then((r) => setItems(r.items)).catch(() => setItems([])), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [user, q]);
  if (!user) return null;
  return (
    <div className="wrap page">
      <PageHead title="Customers" sub="Search by name, email or account number." />
      <div className="filters"><label className="search grow-1"><Icon name="search" /><span className="sr-only">Search customers</span><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or account number" /></label></div>
      {items === null ? <ListSkel n={5} /> : !items.length ? <Empty icon="users" title="No one matches" text="Try part of a name or the last digits of an account." /> : (
        <div className="panel">
          {items.map((c) => (
            <Link key={c.id} to={`/staff/customers/${c.id}`} className="act">
              <span className="avatar sm" aria-hidden="true">{c.name[0]}</span>
              <span className="act-main"><span className="act-name">{c.name}{c.status === 'frozen' && <Badge status="frozen" />}</span><span className="act-sub">{c.role === 'merchant' ? 'Merchant' : 'Customer'} {'·'} {c.email}</span></span>
              <span className="act-amt"><span className="num amt">{money(c.total_cents)}</span><span className="act-sub">{[c.city, c.state].filter(Boolean).join(', ')}</span></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

type CustDetail = { id: string; email: string; role: string; status: string; first_name: string; last_name: string; business_name: string | null; phone: string | null; address: string | null; city: string | null; state: string | null; zip: string | null; created_at: number; locked_until: number | null;
  accounts: { id: string; number: string; kind: string; nickname: string | null; balance_cents: number; held_cents: number; status: string }[]; activity: Activity[] };

export function CustomerDetail() {
  const user = useRequire([...STAFF]);
  const { id = '' } = useParams();
  const { toast } = useSession();
  const [c, setC] = useState<CustDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [freeze, setFreeze] = useState(false);
  const load = () => api<CustDetail>(`/staff/customers/${id}`).then(setC).catch((e: ApiError) => setErr(e.message));
  useEffect(() => { if (user) load(); }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  if (err) return <div className="wrap page"><Empty icon="users" title="We could not find that customer" text={err}><Link to="/staff/customers" className="btn btn-primary">Back to customers</Link></Empty></div>;
  const name = c ? c.business_name ?? `${c.first_name} ${c.last_name}` : 'Customer';
  const unfreeze = async () => { try { await api(`/staff/customers/${id}/unfreeze`, {}); toast(`${name} can move money again.`); load(); } catch (e) { toast((e as ApiError).message); } };

  return (
    <div className="wrap page">
      <PageHead title={name} back="/staff/customers" sub={c && <>{c.role === 'merchant' ? 'Merchant' : 'Customer'} since {shortDate(c.created_at)} <Badge status={c.status} /></>}>
        {c && user.role === 'manager' && (c.status === 'frozen' ? <button className="btn btn-ghost btn-sm" onClick={unfreeze}>Remove hold</button> : <button className="btn btn-ghost btn-sm" onClick={() => setFreeze(true)}><Icon name="lock" />Put on hold</button>)}
      </PageHead>
      {!c ? <Skel h={200} r={14} /> : (
        <div className="cust">
          <dl className="facts panel pad">
            <div><dt>Email</dt><dd>{c.email}</dd></div>
            <div><dt>Phone</dt><dd className="num">{c.phone ? phone(c.phone) : '—'}</dd></div>
            <div><dt>Address</dt><dd>{c.address ? `${c.address}, ${c.city}, ${c.state} ${c.zip}` : '—'}</dd></div>
            {c.locked_until && c.locked_until > Date.now() && <div><dt>Sign in</dt><dd>Paused until {dateTime(c.locked_until)}</dd></div>}
          </dl>
          <div>
            <h2 className="h3">Accounts</h2>
            <div className="panel">
              {c.accounts.map((a) => (
                <div key={a.id} className="req">
                  <span className="act-main"><span className="act-name">{a.nickname || ACCT_LABEL[a.kind]} {a.status === 'closed' && <span className="badge">Closed</span>}</span><span className="act-sub num">{a.number}</span></span>
                  <span className="act-amt"><span className="num amt">{money(a.balance_cents)}</span>{a.held_cents > 0 && <span className="act-sub num">{money(a.held_cents)} on hold</span>}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {c && (
        <section className="sec">
          <h2 className="h3">Recent activity</h2>
          {c.activity.length ? <div className="panel">{c.activity.map((a) => <ActivityRow key={a.id} a={a} staff />)}</div> : <p className="muted">No activity yet.</p>}
        </section>
      )}
      {freeze && <ReasonDialog title={`Put ${name} on hold?`} intro="They can still sign in and see their accounts, but cannot move money until you remove the hold." label="Reason" hint="We email this to the customer." action="Put on hold"
        onClose={() => setFreeze(false)} onSubmit={async (reason) => { await api(`/staff/customers/${id}/freeze`, { reason }); setFreeze(false); toast(`${name} is on hold.`); load(); }} />}
    </div>
  );
}

type Audit = { id: string; action: string; target: string | null; detail: string | null; created_at: number; actor_name: string; actor_role: string };
const ACTION: Record<string, string> = {
  login: 'Signed in', logout: 'Signed out', signup: 'Opened a profile', login_failed: 'Typed a wrong password', login_locked: 'Was locked out', transfer_sent: 'Sent money', transfer_held: 'Started a transfer that needs approval',
  transfer_internal: 'Moved money between accounts', transfer_cancelled: 'Cancelled a transfer', deposit: 'Deposited a check', deposit_held: 'Deposited a check for review', withdraw: 'Withdrew cash',
  approval_approved: 'Approved a transfer', approval_declined: 'Declined a transfer', dispute_opened: 'Opened a dispute', dispute_refunded: 'Refunded a dispute', dispute_denied: 'Closed a dispute without refund',
  user_frozen: 'Put a profile on hold', user_unfrozen: 'Removed a hold', request_created: 'Sent a payment request', request_paid: 'Paid a request', request_declined: 'Declined a request', request_cancelled: 'Cancelled a request',
  account_opened: 'Opened an account', account_closed: 'Closed an account', profile_updated: 'Updated their details', password_changed: 'Changed their password', email_changed: 'Changed their email', logout_all: 'Signed out everywhere',
};

export function AuditLog() {
  const user = useRequire(['manager']);
  const [items, setItems] = useState<Audit[] | null>(null);
  const [who, setWho] = useState('');
  useEffect(() => { if (user) api<{ items: Audit[] }>('/staff/audit').then((r) => setItems(r.items)).catch(() => setItems([])); }, [user]);
  if (!user) return null;
  const shown = items?.filter((a) => !who || (who === 'staff' ? ['employee', 'manager'].includes(a.actor_role) : !['employee', 'manager'].includes(a.actor_role)));
  const amount = (d: string | null) => { try { const x = JSON.parse(d ?? '{}'); return x.cents ? money(x.cents) : x.reason ?? x.note ?? ''; } catch { return ''; } };
  return (
    <div className="wrap page">
      <PageHead title="Audit log" sub="Every sign in, transfer and staff decision. Nobody can edit or delete these." />
      <div className="filters">
        <select className="input select-sm" aria-label="Who" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Everyone</option><option value="staff">Staff only</option><option value="customers">Customers only</option></select>
      </div>
      {!shown ? <ListSkel n={6} /> : !shown.length ? <Empty icon="shield" title="Nothing logged yet" /> : (
        <div className="table-wrap panel">
          <table className="table audit">
            <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What</th><th scope="col">Detail</th></tr></thead>
            <tbody>{shown.map((a) => (
              <tr key={a.id}><td className="nowrap muted">{dateTime(a.created_at)}</td><td className="nowrap">{a.actor_name}<span className="muted small block">{a.actor_role}</span></td><td>{ACTION[a.action] ?? a.action}</td><td className="num">{amount(a.detail)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
