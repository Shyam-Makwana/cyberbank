import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ROUTING_NUMBER, type Account as Acct, type Activity } from '../../shared/schema';
import { Icon } from '../components/Icon';
import { ActivityList, Button, Dialog, Empty, Field, FormError, Guilloche, ListSkel, PageHead, Skel } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { ACCT_LABEL, money, shortDate } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';
import type { Accounts } from './Dashboard';

export default function Account() {
  const user = useRequire(['customer', 'merchant']);
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { toast } = useSession();
  const [a, setA] = useState<Acct | null>(null);
  const [items, setItems] = useState<Activity[] | null>(null);
  const [count, setCount] = useState(0);
  const [missing, setMissing] = useState(false);
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(false);
  const [closing, setClosing] = useState(false);

  const load = () => {
    api<Accounts>('/accounts').then((r) => { setCount(r.items.length); const x = r.items.find((i) => i.id === id); if (x) setA(x); else setMissing(true); }).catch(() => setMissing(true));
    api<{ items: Activity[] }>(`/activity?account=${id}&limit=60`).then((r) => setItems(r.items)).catch(() => setItems([]));
  };
  useEffect(() => { if (user) load(); }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  if (missing) return <div className="wrap page"><Empty icon="bank" title="We could not find that account" text="It may be closed."><Link to="/home" className="btn btn-primary">Back to home</Link></Empty></div>;

  const name = a ? a.nickname || ACCT_LABEL[a.kind] : '';
  return (
    <div className="wrap page">
      <PageHead title={a ? name : 'Account'} back="/home" sub={a && `${ACCT_LABEL[a.kind]} account, opened ${shortDate(a.created_at)}`}>
        {a && <>
          <Link to={`/move?tab=send&from=${a.id}`} className="btn btn-primary btn-sm"><Icon name="send" />Send</Link>
          <Link to={`/statements?account=${a.id}`} className="btn btn-ghost btn-sm"><Icon name="doc" />Statements</Link>
        </>}
      </PageHead>

      <div className="acct-detail">
        <div className="note">
          <Guilloche />
          <div className="note-top"><span>Available</span></div>
          <div className="note-bal num">{a ? money(a.balance_cents - a.held_cents) : <Skel h={40} w={180} />}</div>
          <div className="note-sub">{a && (a.held_cents > 0 ? <>Balance <span className="num">{money(a.balance_cents)}</span>, <span className="num">{money(a.held_cents)}</span> on hold</> : 'Nothing on hold')}</div>
        </div>
        <dl className="facts panel">
          <div><dt>Account number</dt><dd className="num">{a ? (show ? a.number : `•••• ${a.number.slice(-4)}`) : ''}
            <button className="link small" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button></dd></div>
          <div><dt>Routing number</dt><dd className="num">{ROUTING_NUMBER}</dd></div>
          <div><dt>Nickname</dt><dd>{a?.nickname || <span className="muted">None</span>}<button className="link small" onClick={() => setEdit(true)}>Edit</button></dd></div>
          <div><dt>Close account</dt><dd><button className="link small danger" onClick={() => setClosing(true)} disabled={!a}>Close this account</button></dd></div>
        </dl>
      </div>

      <section className="sec">
        <div className="sec-head"><h2>Activity</h2><span className="muted small">Right column shows the balance after each one</span></div>
        {items === null ? <ListSkel /> : items.length ? <ActivityList items={items} showBalance /> : <Empty icon="list" title="Nothing here yet" text="Move money into this account to get started." />}
      </section>

      {edit && a && <Nickname a={a} onClose={() => setEdit(false)} onDone={() => { setEdit(false); load(); }} />}
      {closing && a && (
        <Dialog title="Close this account?" onClose={() => setClosing(false)}>
          <CloseAccount a={a} last={count <= 1} onDone={() => { toast('Account closed.'); nav('/home'); }} onClose={() => setClosing(false)} />
        </Dialog>
      )}
    </div>
  );
}

function Nickname({ a, onClose, onDone }: { a: Acct; onClose: () => void; onDone: () => void }) {
  const f = useForm({ nickname: a.nickname ?? '' });
  return (
    <Dialog title="Account nickname" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api(`/accounts/${a.id}`, f.v, 'PATCH'); onDone(); }); }}>
        <FormError msg={f.err} />
        <Field id="nickname" label="Nickname" error={f.errs.nickname} hint="Leave empty to use the account type."><input className="input" maxLength={30} {...f.bind('nickname')} /></Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Save</Button></div>
      </form>
    </Dialog>
  );
}

function CloseAccount({ a, last, onDone, onClose }: { a: Acct; last: boolean; onDone: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const blocked = last ? 'You need at least one open account.' : a.balance_cents !== 0 || a.held_cents !== 0 ? `Move the ${money(a.balance_cents)} out first. You can only close an account with a $0.00 balance.` : null;
  const go = async () => {
    setBusy(true);
    try { await api(`/accounts/${a.id}/close`, {}); onDone(); } catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <div className="stack">
      {blocked ? <p>{blocked}</p> : <p>Your history stays in statements. You cannot reopen it later.</p>}
      <FormError msg={err} />
      <div className="actions">
        <button className="btn btn-ghost" onClick={onClose}>{blocked ? 'OK' : 'Keep it'}</button>
        {blocked ? (!last && <Link to={`/move?tab=internal&from=${a.id}`} className="btn btn-primary">Move money out</Link>) : <Button busy={busy} className="btn btn-danger" onClick={go}>Close account</Button>}
      </div>
    </div>
  );
}
