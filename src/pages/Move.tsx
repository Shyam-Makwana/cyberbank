import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LIMITS, needsFor, type Account } from '../../shared/schema';
import { Icon } from '../components/Icon';
import { Button, CodeDialog, Field, FormError, PageHead, Skel } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { acctName, maskLast4, money } from '../lib/format';
import { useRequire } from '../lib/session';
import { useForm } from './Auth';
import { useAccounts } from './Dashboard';

type Tab = 'send' | 'internal' | 'deposit' | 'withdraw';
const TABS: [Tab, string][] = [['send', 'Send'], ['internal', 'Between my accounts'], ['deposit', 'Deposit'], ['withdraw', 'Withdraw']];
type Payee = { id: string; name: string; number: string; nickname: string | null };
type Recipient = { name: string; last4: string; saved: boolean; needs_code: boolean };
type Done = { id: string; status: string; title: string; sub: string };

export const toCents = (s: string) => { const n = Number(s.replace(/[$,\s]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };

function AccountSelect({ id, label, accounts, value, onChange, error, exclude }: { id: string; label: string; accounts: Account[]; value: string; onChange: (v: string) => void; error?: string; exclude?: string }) {
  return (
    <Field id={id} label={label} error={error}>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {accounts.filter((a) => a.id !== exclude).map((a) => <option key={a.id} value={a.id}>{acctName(a)} {'\u00b7'} {money(a.balance_cents - a.held_cents)}</option>)}
      </select>
    </Field>
  );
}

function AmountInput(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <div className="amount"><span aria-hidden="true">$</span><input className="input num" inputMode="decimal" autoComplete="off" placeholder="0.00" {...p} /></div>;
}

function Success({ d, again }: { d: Done; again: () => void }) {
  const pending = d.status === 'pending';
  return (
    <div className="done">
      <span className={`done-ic${pending ? ' wait' : ''}`}><Icon name={pending ? 'clock' : 'check'} /></span>
      <h2>{d.title}</h2>
      <p className="muted">{d.sub}</p>
      <div className="actions center">
        <Link to={`/activity/${d.id}`} className="btn btn-ghost">See details</Link>
        <button className="btn btn-primary" onClick={again}>Make another</button>
      </div>
    </div>
  );
}

export default function Move() {
  const user = useRequire(['customer', 'merchant']);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some(([t]) => t === params.get('tab')) ? params.get('tab') : 'send') as Tab;
  const { data, load } = useAccounts();
  const [done, setDone] = useState<Done | null>(null);
  useEffect(() => setDone(null), [tab]);
  if (!user) return null;
  const frozen = user.status === 'frozen';

  return (
    <div className="wrap page narrow">
      <PageHead title="Move money" />
      <div className="tabs" role="tablist" aria-label="Kind of transfer">
        {TABS.map(([t, l]) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setParams({ tab: t }, { replace: true })}>{l}</button>)}
      </div>
      <div className="panel pad" role="tabpanel">
        {frozen ? <p>Your profile is on hold, so you cannot move money right now. Contact us at hello@shyammakwana.com.</p>
          : !data ? <div className="stack"><Skel h={44} /><Skel h={44} /><Skel h={44} /></div>
          : done ? <Success d={done} again={() => { setDone(null); load(); }} />
          : tab === 'send' ? <Send accounts={data.items} from={params.get('from')} to={params.get('to')} onDone={(d) => { setDone(d); load(); }} />
          : tab === 'internal' ? <Internal accounts={data.items} from={params.get('from')} onDone={(d) => { setDone(d); load(); }} />
          : tab === 'deposit' ? <Deposit accounts={data.items} onDone={(d) => { setDone(d); load(); }} />
          : <Withdraw accounts={data.items} onDone={(d) => { setDone(d); load(); }} />}
      </div>
    </div>
  );
}

function Send({ accounts, from, to, onDone }: { accounts: Account[]; from: string | null; to: string | null; onDone: (d: Done) => void }) {
  const f = useForm({ from: accounts.some((a) => a.id === from) ? from! : accounts[0]?.id ?? '', to: to ?? '', amount: '', memo: '' });
  const [payees, setPayees] = useState<Payee[]>([]);
  const [rcpt, setRcpt] = useState<Recipient | null>(null);
  const [lookErr, setLookErr] = useState<string | null>(null);
  const [save, setSave] = useState(true);
  const [review, setReview] = useState(false);
  const [code, setCode] = useState(false);
  useEffect(() => { api<{ items: Payee[] }>('/payees').then((r) => setPayees(r.items)).catch(() => {}); if (to) lookup(to); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lookup = async (to = f.v.to) => {
    setRcpt(null); setLookErr(null);
    if (to.trim().length < 3) return;
    try { setRcpt(await api<Recipient>(`/move/recipient?to=${encodeURIComponent(to.trim())}`)); } catch (e) { setLookErr((e as ApiError).fields.to ?? (e as ApiError).message); }
  };
  const cents = toCents(f.v.amount);
  const needs = needsFor(cents);
  const acct = accounts.find((a) => a.id === f.v.from);
  const body = (extra = {}) => ({ ...f.v, save_payee: rcpt && !rcpt.saved ? save : undefined, ...extra });
  const finish = (r: { id: string; status: string }) => onDone({
    id: r.id, status: r.status,
    title: r.status === 'pending' ? `${money(cents)} is waiting for approval` : `You sent ${money(cents)} to ${rcpt?.name}`,
    sub: r.status === 'pending' ? `Transfers over ${needs === 'manager' ? '$10,000 are checked by a manager' : '$1,000 are checked by our team'}. The money is on hold until then, and we will email you.` : 'It is already in their account.',
  });
  const submit = () => f.run(async () => {
    try { finish(await api('/move/send', body())); }
    catch (e) { if ((e as ApiError).status === 428) { setCode(true); return; } setReview(false); throw e; }
  });

  if (review && rcpt && acct) return (
    <div className="stack">
      <h2 className="h3">Check the details</h2>
      <dl className="facts review">
        <div><dt>To</dt><dd>{rcpt.name} <span className="muted num">{maskLast4(rcpt.last4)}</span></dd></div>
        <div><dt>From</dt><dd>{acctName(acct)}</dd></div>
        <div><dt>Amount</dt><dd className="num big">{money(cents)}</dd></div>
        {f.v.memo && <div><dt>Note</dt><dd>{f.v.memo}</dd></div>}
      </dl>
      {needs && <div className="alert alert-info"><Icon name="clock" /><span>This is over {needs === 'manager' ? '$10,000, so a manager' : '$1,000, so our team'} will check it first. The money is held until then. You can cancel while it waits.</span></div>}
      {rcpt.needs_code && <p className="muted small">{rcpt.name} is new to you, so we will ask for a code from your email.</p>}
      <FormError msg={f.err} />
      <div className="actions"><button className="btn btn-ghost" onClick={() => setReview(false)}>Edit</button><Button busy={f.busy} onClick={submit}>Send {money(cents)}</Button></div>
      {code && <CodeDialog purpose="send" title="Confirm it is you" what={`Sending ${money(cents)} to ${rcpt.name}.`} onClose={() => setCode(false)}
        onDone={async (c) => { finish(await api('/move/send', body(c))); setCode(false); }} />}
    </div>
  );

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!rcpt) errs.to = lookErr ?? 'Enter an email or account number';
    if (!cents) errs.amount = 'Enter an amount like 25 or 25.50';
    else if (acct && cents > acct.balance_cents - acct.held_cents) errs.amount = `You have ${money(acct.balance_cents - acct.held_cents)} available in this account`;
    if (Object.keys(errs).length) { f.run(async () => { throw new ApiError(422, 'VALIDATION', '', errs); }); return; }
    setReview(true);
  };

  return (
    <form className="stack" noValidate onSubmit={next}>
      {payees.length > 0 && (
        <div className="chips" role="group" aria-label="Saved people">
          {payees.slice(0, 6).map((p) => <button type="button" key={p.id} className={`chip${f.v.to === p.number ? ' on' : ''}`} onClick={() => { f.setV((o) => ({ ...o, to: p.number })); lookup(p.number); }}>{p.nickname || p.name}</button>)}
        </div>
      )}
      <Field id="to" label="To" error={f.errs.to || lookErr || undefined} hint={rcpt ? <span className="ok-hint"><Icon name="check" />{rcpt.name}, account ending {rcpt.last4}{rcpt.saved ? ', saved' : ''}</span> : 'Their email or 10 digit account number.'}>
        <input className="input" autoComplete="off" {...f.bind('to')} onBlur={() => lookup()} />
      </Field>
      {rcpt && !rcpt.saved && <label className="check"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />Save {rcpt.name} for next time</label>}
      <AccountSelect id="from" label="From" accounts={accounts} value={f.v.from} onChange={(v) => f.setV((o) => ({ ...o, from: v }))} />
      <Field id="amount" label="Amount" error={f.errs.amount} hint={`Up to $1,000 arrives right away. Daily limit $25,000.`}><AmountInput {...f.bind('amount')} /></Field>
      <Field id="memo" label="Note (optional)" error={f.errs.memo}><input className="input" maxLength={120} {...f.bind('memo')} /></Field>
      <FormError msg={f.err} />
      <Button busy={f.busy} className="btn btn-primary btn-block">Review</Button>
    </form>
  );
}

function Internal({ accounts, from, onDone }: { accounts: Account[]; from: string | null; onDone: (d: Done) => void }) {
  const first = accounts.some((a) => a.id === from) ? from! : accounts[0]?.id ?? '';
  const f = useForm({ from: first, to: accounts.find((a) => a.id !== first)?.id ?? '', amount: '', memo: '' });
  if (accounts.length < 2) return <p>You need two accounts to move money between them. <Link to="/home">Open another account</Link> from home.</p>;
  const name = (id: string) => acctName(accounts.find((a) => a.id === id)!);
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => {
      const r = await api<{ id: string; status: string }>('/move/internal', f.v);
      onDone({ id: r.id, status: r.status, title: `Moved ${money(toCents(f.v.amount))}`, sub: `From ${name(f.v.from)} to ${name(f.v.to)}.` });
    }); }}>
      <AccountSelect id="from" label="From" accounts={accounts} value={f.v.from} onChange={(v) => f.setV((o) => ({ ...o, from: v, to: o.to === v ? accounts.find((a) => a.id !== v)!.id : o.to }))} />
      <AccountSelect id="to" label="To" accounts={accounts} value={f.v.to} exclude={f.v.from} onChange={(v) => f.setV((o) => ({ ...o, to: v }))} error={f.errs.to} />
      <Field id="amount" label="Amount" error={f.errs.amount}><AmountInput {...f.bind('amount')} /></Field>
      <Field id="memo" label="Note (optional)" error={f.errs.memo}><input className="input" maxLength={120} {...f.bind('memo')} /></Field>
      <FormError msg={f.err} />
      <Button busy={f.busy} className="btn btn-primary btn-block">Move money</Button>
    </form>
  );
}

function Deposit({ accounts, onDone }: { accounts: Account[]; onDone: (d: Done) => void }) {
  const f = useForm({ to: accounts[0]?.id ?? '', amount: '', memo: '' });
  const big = toCents(f.v.amount) > LIMITS.instantDeposit;
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => {
      const r = await api<{ id: string; status: string }>('/move/deposit', f.v);
      const amt = money(toCents(f.v.amount));
      onDone({ id: r.id, status: r.status, title: r.status === 'pending' ? `${amt} deposit is being reviewed` : `${amt} deposited`, sub: r.status === 'pending' ? 'We check deposits over $2,000 first. We will email you when the money is available.' : 'The money is available now.' });
    }); }}>
      <p className="muted">This is a demo, so there is no check photo. Enter the amount on the check.</p>
      <AccountSelect id="to" label="Deposit into" accounts={accounts} value={f.v.to} onChange={(v) => f.setV((o) => ({ ...o, to: v }))} />
      <Field id="amount" label="Check amount" error={f.errs.amount} hint={big ? 'Over $2,000, so we review it before the money is available.' : 'Up to $2,000 is available right away.'}><AmountInput {...f.bind('amount')} /></Field>
      <Field id="memo" label="Note (optional)" error={f.errs.memo}><input className="input" maxLength={120} placeholder="Mobile check deposit" {...f.bind('memo')} /></Field>
      <FormError msg={f.err} />
      <Button busy={f.busy} className="btn btn-primary btn-block">Deposit</Button>
    </form>
  );
}

function Withdraw({ accounts, onDone }: { accounts: Account[]; onDone: (d: Done) => void }) {
  const f = useForm({ from: accounts[0]?.id ?? '', amount: '', memo: '' });
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => {
      const r = await api<{ id: string; status: string }>('/move/withdraw', f.v);
      onDone({ id: r.id, status: r.status, title: `${money(toCents(f.v.amount))} withdrawn`, sub: 'In a real bank you would collect this at a branch or ATM.' });
    }); }}>
      <AccountSelect id="from" label="Withdraw from" accounts={accounts} value={f.v.from} onChange={(v) => f.setV((o) => ({ ...o, from: v }))} />
      <Field id="amount" label="Amount" error={f.errs.amount} hint="Up to $5,000 at a time."><AmountInput {...f.bind('amount')} /></Field>
      <FormError msg={f.err} />
      <Button busy={f.busy} className="btn btn-primary btn-block">Withdraw</Button>
    </form>
  );
}
