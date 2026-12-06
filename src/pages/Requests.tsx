import { useEffect, useState } from 'react';
import { Badge, Button, CodeDialog, Dialog, Empty, Field, FormError, ListSkel, PageHead } from '../components/ui';
import { Icon } from '../components/Icon';
import { api, ApiError } from '../lib/api';
import { acctName, ago, money } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';
import { useAccounts } from './Dashboard';
import { toCents } from './Move';

type Req = { id: string; amount_cents: number; note: string | null; status: string; created_at: number; decided_at: number | null; merchant_name: string; customer_name: string; customer_email: string; transfer_id: string | null };

export default function Requests() {
  const user = useRequire(['customer', 'merchant']);
  const { toast } = useSession();
  const { data: accts, load: loadAccts } = useAccounts();
  const [items, setItems] = useState<Req[] | null>(null);
  const [pay, setPay] = useState<Req | null>(null);
  const [from, setFrom] = useState('');
  const [code, setCode] = useState(false);
  const [creating, setCreating] = useState(false);
  const load = () => api<{ items: Req[] }>('/requests').then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (accts && !from) setFrom(accts.items[0]?.id ?? ''); }, [accts, from]);
  if (!user) return null;
  const merchant = user.role === 'merchant';

  const act = async (r: Req, what: 'decline' | 'cancel') => {
    try { await api(`/requests/${r.id}/${what}`, {}); toast(what === 'decline' ? 'Request declined. We let them know.' : 'Request cancelled.'); load(); } catch (e) { toast((e as ApiError).message); }
  };
  const open = items?.filter((r) => r.status === 'pending') ?? [];
  const past = items?.filter((r) => r.status !== 'pending') ?? [];
  const fromAcct = accts?.items.find((a) => a.id === from);
  const short = pay && fromAcct ? fromAcct.balance_cents - fromAcct.held_cents < pay.amount_cents : false;

  const row = (r: Req) => (
    <div key={r.id} className="req">
      <span className="act-ic k-payment"><Icon name={merchant ? 'user' : 'store'} /></span>
      <span className="act-main">
        <span className="act-name">{merchant ? r.customer_name : r.merchant_name}</span>
        <span className="act-sub">{r.note ? `"${r.note}" · ` : ''}{ago(r.created_at)}</span>
      </span>
      <span className="num req-amt">{money(r.amount_cents)}</span>
      <span className="req-act">
        {r.status !== 'pending' ? <Badge status={r.status} /> : merchant ? <button className="btn btn-ghost btn-sm" onClick={() => act(r, 'cancel')}>Cancel request</button>
          : <><button className="btn btn-ghost btn-sm" onClick={() => act(r, 'decline')}>Decline</button><button className="btn btn-primary btn-sm" onClick={() => setPay(r)}>Pay</button></>}
      </span>
    </div>
  );

  return (
    <div className="wrap page">
      <PageHead title={merchant ? 'Get paid' : 'Requests'} sub={merchant ? 'Ask a CyberBank customer to pay you. They get an email and pay in two taps.' : 'Shops that bank with us can ask you to pay. Nothing moves until you say yes.'}>
        {merchant && <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}><Icon name="plus" />New request</button>}
      </PageHead>
      {items === null ? <ListSkel n={3} /> : !items.length ? (
        <Empty icon="receipt" title={merchant ? 'No requests yet' : 'No requests'} text={merchant ? 'Send your first request to a customer.' : 'When a shop asks you to pay, it shows up here.'}>
          {merchant && <button className="btn btn-primary" onClick={() => setCreating(true)}>New request</button>}
        </Empty>
      ) : (
        <>
          <section className="sec first"><h2 className="h3">Waiting</h2>{open.length ? <div className="panel">{open.map(row)}</div> : <p className="muted">Nothing waiting.</p>}</section>
          {past.length > 0 && <section className="sec"><h2 className="h3">Earlier</h2><div className="panel">{past.map(row)}</div></section>}
        </>
      )}

      {pay && !code && accts && (
        <Dialog title={`Pay ${pay.merchant_name}`} onClose={() => setPay(null)}>
          <div className="stack">
            <p className="num big">{money(pay.amount_cents)}</p>
            {pay.note && <p className="muted">"{pay.note}"</p>}
            <Field id="from" label="Pay from" error={short ? 'Not enough available in this account' : undefined}>
              <select id="from" className="input" value={from} onChange={(e) => setFrom(e.target.value)}>
                {accts.items.map((a) => <option key={a.id} value={a.id}>{acctName(a)} {'\u00b7'} {money(a.balance_cents - a.held_cents)}</option>)}
              </select>
            </Field>
            <p className="muted small">We will ask for a code from your email to confirm.</p>
            <div className="actions"><button className="btn btn-ghost" onClick={() => setPay(null)}>Cancel</button><Button disabled={short} onClick={() => setCode(true)}>Continue</Button></div>
          </div>
        </Dialog>
      )}
      {pay && code && (
        <CodeDialog purpose="pay" title="Confirm it is you" what={`Paying ${money(pay.amount_cents)} to ${pay.merchant_name}.`} onClose={() => setCode(false)}
          onDone={async (c) => { await api(`/requests/${pay.id}/pay`, { from, ...c }); setCode(false); setPay(null); toast(`Paid ${money(pay.amount_cents)} to ${pay.merchant_name}.`); load(); loadAccts(); }} />
      )}
      {creating && accts && <NewRequest accounts={accts.items} onClose={() => setCreating(false)} onDone={() => { setCreating(false); toast('Request sent.'); load(); }} />}
    </div>
  );
}

function NewRequest({ accounts, onClose, onDone }: { accounts: { id: string; kind: string; nickname: string | null; number: string }[]; onClose: () => void; onDone: () => void }) {
  const f = useForm({ customer: '', amount: '', note: '', account: accounts[0]?.id ?? '' });
  return (
    <Dialog title="New payment request" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api('/requests', f.v); onDone(); }); }}>
        <FormError msg={f.err} />
        <Field id="customer" label="Customer email" error={f.errs.customer} hint="They need a CyberBank account. In the demo, try alex.rivera@cyberbank.demo">
          <input className="input" type="email" autoComplete="off" {...f.bind('customer')} />
        </Field>
        <Field id="amount" label="Amount" error={f.errs.amount} hint={toCents(f.v.amount) ? `They will be asked to pay ${money(toCents(f.v.amount))}.` : 'Up to $10,000.'}>
          <div className="amount"><span aria-hidden="true">$</span><input className="input num" inputMode="decimal" placeholder="0.00" {...f.bind('amount')} /></div>
        </Field>
        <Field id="note" label="What is it for?" error={f.errs.note}><input className="input" maxLength={120} placeholder="Catering order for Friday" {...f.bind('note')} /></Field>
        {accounts.length > 1 && (
          <Field id="account" label="Pay into" error={f.errs.account}>
            <select className="input" {...f.bind('account')}>{accounts.map((a) => <option key={a.id} value={a.id}>{acctName(a)}</option>)}</select>
          </Field>
        )}
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Send request</Button></div>
      </form>
    </Dialog>
  );
}
