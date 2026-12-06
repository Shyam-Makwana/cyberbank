import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Account, Activity } from '../../shared/schema';
import { Icon, type IconName } from '../components/Icon';
import { displayName } from '../components/Layout';
import { ActivityList, Button, Dialog, Empty, Field, FormError, Guilloche, ListSkel, Skel } from '../components/ui';
import { api } from '../lib/api';
import { ACCT_LABEL, maskNum, money } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';

export type Accounts = { items: Account[]; total_cents: number; available_cents: number; requests_pending: number; transfers_pending: number };

export function useAccounts() {
  const [data, setData] = useState<Accounts | null>(null);
  const load = useCallback(() => api<Accounts>('/accounts').then(setData).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  return { data, load };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function OpenAccount({ merchant, onClose, onDone }: { merchant: boolean; onClose: () => void; onDone: () => void }) {
  const { toast } = useSession();
  const f = useForm({ kind: 'savings', nickname: '' });
  const kinds = merchant ? ['business', 'checking', 'savings'] : ['checking', 'savings'];
  return (
    <Dialog title="Open an account" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api('/accounts', f.v); toast(`${ACCT_LABEL[f.v.kind]} account opened.`); onDone(); onClose(); }); }}>
        <FormError msg={f.err} />
        <fieldset className="seg-field"><legend>Type</legend>
          <div className="seg">{kinds.map((k) => <label key={k} className={f.v.kind === k ? 'on' : ''}><input type="radio" name="kind" checked={f.v.kind === k} onChange={() => f.setV((o) => ({ ...o, kind: k }))} />{ACCT_LABEL[k]}</label>)}</div>
        </fieldset>
        <Field id="nickname" label="Nickname (optional)" error={f.errs.nickname} hint="For example: Rainy day, Rent, Travel."><input className="input" maxLength={30} {...f.bind('nickname')} /></Field>
        <p className="muted small">No fees and no minimum balance. You can have up to 5 accounts.</p>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Open account</Button></div>
      </form>
    </Dialog>
  );
}

export function AccountCard({ a }: { a: Account }) {
  return (
    <Link to={`/accounts/${a.id}`} className="acct">
      <span className="acct-name">{a.nickname || ACCT_LABEL[a.kind]}<span className="muted num">{maskNum(a.number)}</span></span>
      <span className="acct-bal num">{money(a.balance_cents - a.held_cents)}</span>
      <span className="acct-sub">{a.held_cents > 0 ? <><span className="num">{money(a.held_cents)}</span> on hold</> : 'Available'}</span>
    </Link>
  );
}

const ACTIONS: [string, string, IconName][] = [['/move?tab=send', 'Send money', 'send'], ['/move?tab=internal', 'Between my accounts', 'swap'], ['/move?tab=deposit', 'Deposit a check', 'down'], ['/move?tab=withdraw', 'Withdraw cash', 'up']];

export default function Dashboard() {
  const user = useRequire(['customer', 'merchant']);
  const { data, load } = useAccounts();
  const [recent, setRecent] = useState<Activity[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (user) api<{ items: Activity[] }>('/activity?limit=8').then((r) => setRecent(r.items)).catch(() => setRecent([])); }, [user]);
  if (!user) return null;
  const held = data ? data.total_cents - data.available_cents : 0;

  return (
    <div className="wrap page">
      <h1 className="greet">{greeting()}, {user.business_name ?? user.first_name}</h1>

      <div className="dash-top">
        <div className="note note-lg">
          <Guilloche />
          <div className="note-top"><span>Available to spend</span><span>{data ? `${data.items.length} ${data.items.length === 1 ? 'account' : 'accounts'}` : ''}</span></div>
          <div className="note-bal num">{data ? money(data.available_cents) : <Skel h={44} w={200} />}</div>
          <div className="note-sub">{data && (held > 0 ? <>Balance <span className="num">{money(data.total_cents)}</span>, with <span className="num">{money(held)}</span> on hold</> : <>Total across your accounts</>)}</div>
        </div>
        <nav className="quick" aria-label="Quick actions">
          {ACTIONS.filter(([to]) => !(to.endsWith('internal') && data && data.items.length < 2)).map(([to, label, ic]) => <Link key={to} to={to} className="quick-btn"><span className="quick-ic"><Icon name={ic} /></span>{label}</Link>)}
        </nav>
      </div>

      {data && (data.requests_pending > 0 || data.transfers_pending > 0) && (
        <div className="notices">
          {data.requests_pending > 0 && user.role === 'customer' && (
            <Link to="/requests" className="notice"><Icon name="receipt" /><span><strong>{data.requests_pending} {data.requests_pending === 1 ? 'request' : 'requests'} to pay</strong><span className="muted">Review and pay or decline</span></span><Icon name="chevron" /></Link>
          )}
          {data.transfers_pending > 0 && (
            <Link to="/activity?status=pending" className="notice"><Icon name="clock" /><span><strong>{data.transfers_pending} waiting for approval</strong><span className="muted">The money is on hold until the bank decides</span></span><Icon name="chevron" /></Link>
          )}
        </div>
      )}

      <section className="sec">
        <div className="sec-head"><h2>Accounts</h2><button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}><Icon name="plus" />Open account</button></div>
        {data ? <div className="accts">{data.items.map((a) => <AccountCard key={a.id} a={a} />)}</div> : <div className="accts"><Skel h={112} r={14} /><Skel h={112} r={14} /></div>}
      </section>

      <section className="sec">
        <div className="sec-head"><h2>Recent activity</h2><Link to="/activity" className="btn btn-ghost btn-sm">See all</Link></div>
        {recent === null ? <ListSkel n={4} /> : recent.length ? <ActivityList items={recent} /> : <Empty icon="list" title="No activity yet" text="Deposit a check or send money and it shows up here." />}
      </section>

      {open && <OpenAccount merchant={user.role === 'merchant'} onClose={() => setOpen(false)} onDone={load} />}
      <p className="sr-only">Signed in as {displayName(user)}</p>
    </div>
  );
}
