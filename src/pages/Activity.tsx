import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { Activity as Row } from '../../shared/schema';
import { Icon } from '../components/Icon';
import { ActivityList, Badge, Button, Dialog, Empty, Field, FormError, ListSkel, PageHead, Skel } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { acctName, ACCT_LABEL, fullDate, KIND_LABEL, money, signed } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';
import { useAccounts } from './Dashboard';

const PAGE = 40;

export default function Activity() {
  const user = useRequire(['customer', 'merchant']);
  const [params, setParams] = useSearchParams();
  const { data: accts } = useAccounts();
  const [items, setItems] = useState<Row[] | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(params.get('q') ?? '');
  const filters = { account: params.get('account') ?? '', kind: params.get('kind') ?? '', status: params.get('status') ?? '', q: params.get('q') ?? '' };
  const qs = (extra: Record<string, string> = {}) => new URLSearchParams(Object.entries({ ...filters, ...extra, limit: String(PAGE) }).filter(([, v]) => v)).toString();

  useEffect(() => {
    if (!user) return;
    setItems(null);
    api<{ items: Row[] }>(`/activity?${qs()}`).then((r) => { setItems(r.items); setMore(r.items.length === PAGE); }).catch(() => setItems([]));
  }, [user, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Search waits for a short pause in typing.
  useEffect(() => {
    if (q === filters.q) return;
    const t = setTimeout(() => set('q', q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  const loadMore = async () => {
    if (!items?.length) return;
    setBusy(true);
    try { const r = await api<{ items: Row[] }>(`/activity?${qs({ before: String(items[items.length - 1].created_at) })}`); setItems([...items, ...r.items]); setMore(r.items.length === PAGE); } finally { setBusy(false); }
  };
  if (!user) return null;
  const filtered = !!(filters.account || filters.kind || filters.status || filters.q);

  return (
    <div className="wrap page">
      <PageHead title="Activity" sub="Every transfer, payment and deposit, newest first." />
      <div className="filters">
        <label className="search"><Icon name="search" /><span className="sr-only">Search activity</span>
          <input className="input" type="search" placeholder="Search names or notes" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="input select-sm" aria-label="Account" value={filters.account} onChange={(e) => set('account', e.target.value)}>
          <option value="">All accounts</option>
          {accts?.items.map((a) => <option key={a.id} value={a.id}>{acctName(a)}</option>)}
        </select>
        <select className="input select-sm" aria-label="Type" value={filters.kind} onChange={(e) => set('kind', e.target.value)}>
          <option value="">All types</option>
          {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className="input select-sm" aria-label="Status" value={filters.status} onChange={(e) => set('status', e.target.value)}>
          <option value="">Any status</option><option value="pending">Waiting for approval</option><option value="completed">Completed</option><option value="declined">Declined</option><option value="cancelled">Cancelled</option>
        </select>
      </div>
      {items === null ? <ListSkel n={6} /> : items.length ? (
        <>
          <ActivityList items={items} showBalance={!!filters.account} />
          {more && <div className="center" style={{ marginTop: 20 }}><Button busy={busy} className="btn btn-ghost" onClick={loadMore}>Show older</Button></div>}
        </>
      ) : (
        <Empty icon="search" title={filtered ? 'Nothing matches these filters' : 'No activity yet'} text={filtered ? 'Try a different search or clear the filters.' : 'Your transfers and payments will show up here.'}>
          {filtered && <button className="btn btn-ghost" onClick={() => { setQ(''); setParams({}, { replace: true }); }}>Clear filters</button>}
        </Empty>
      )}
    </div>
  );
}

type Detail = Row & {
  from_name: string | null; to_name: string | null; from_number: string | null; to_number: string | null; from_kind: string | null; to_kind: string | null;
  needs: string | null; decline_reason: string | null; decided_at: number | null; completed_at: number | null; is_sender: boolean; can_cancel: boolean; can_dispute: boolean;
  dispute: { reason: string; status: string; resolution_note: string | null; created_at: number; decided_at: number | null } | null;
  refund: { id: string; amount_cents: number; created_at: number } | null;
};

const side = (name: string | null, kind: string | null, num: string | null) => (name ? `${name}${kind ? `, ${ACCT_LABEL[kind] ?? kind}` : ''}${num ? ` •••• ${num.slice(-4)}` : ''}` : null);

export function TransferDetail() {
  const user = useRequire(['customer', 'merchant']);
  const { id = '' } = useParams();
  const { toast } = useSession();
  const [t, setT] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [dispute, setDispute] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = () => api<Detail>(`/transfers/${id}`).then(setT).catch((e: ApiError) => setErr(e.message));
  useEffect(() => { if (user) load(); }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  if (err) return <div className="wrap page"><Empty icon="search" title="We could not find that transaction" text={err}><Link to="/activity" className="btn btn-primary">Back to activity</Link></Empty></div>;

  const cancel = async () => {
    setBusy(true);
    try { await api(`/transfers/${id}/cancel`, {}); toast('Cancelled. The money is available again.'); load(); } catch (e) { toast((e as ApiError).message); } finally { setBusy(false); }
  };
  const amount = t ? (t.signed_cents === 0 ? money(t.amount_cents) : signed(t.signed_cents)) : '';

  return (
    <div className="wrap page narrow">
      <PageHead title={t ? KIND_LABEL[t.kind] : 'Transaction'} back="/activity" />
      {!t ? <div className="receipt"><Skel h={40} w="50%" /><Skel h={120} /></div> : (
        <div className="receipt">
          <div className="receipt-top">
            <span className="receipt-who">{t.counterparty}</span>
            <span className={`receipt-amt num${t.signed_cents > 0 ? ' in' : ''}${t.status === 'declined' || t.status === 'cancelled' ? ' strike' : ''}`}>{amount}</span>
            <Badge status={t.status} />
          </div>
          {t.status === 'pending' && (
            <div className="alert alert-info"><Icon name="clock" /><span>
              {t.kind === 'deposit' ? 'Check deposits over $2,000 are reviewed before the money is available.' : `Transfers over ${t.needs === 'manager' ? '$10,000 are checked by a manager' : '$1,000 are checked by our team'}. The money is on hold in your account until then.`}
            </span></div>
          )}
          {t.status === 'declined' && t.decline_reason && <div className="alert alert-err"><Icon name="info" /><span>The bank declined this: {t.decline_reason}</span></div>}
          <dl className="facts">
            {t.memo && <div><dt>Note</dt><dd>{t.memo}</dd></div>}
            {side(t.from_name, t.from_kind, t.from_number) && <div><dt>From</dt><dd>{side(t.from_name, t.from_kind, t.from_number)}</dd></div>}
            {side(t.to_name, t.to_kind, t.to_number) && <div><dt>To</dt><dd>{side(t.to_name, t.to_kind, t.to_number)}</dd></div>}
            <div><dt>Started</dt><dd>{fullDate(t.created_at)}</dd></div>
            {t.completed_at && <div><dt>Completed</dt><dd>{fullDate(t.completed_at)}</dd></div>}
            {t.decided_at && t.status !== 'completed' && <div><dt>Decided</dt><dd>{fullDate(t.decided_at)}</dd></div>}
            <div><dt>Reference</dt><dd className="num ref">{t.id.slice(0, 8).toUpperCase()}</dd></div>
          </dl>
          {t.dispute && (
            <div className="dispute-box">
              <div className="row between"><strong>Your dispute</strong><Badge status={t.dispute.status} /></div>
              <p className="muted">"{t.dispute.reason}"</p>
              {t.dispute.resolution_note && <p>The bank said: {t.dispute.resolution_note}</p>}
              {t.refund && <Link to={`/activity/${t.refund.id}`}>See the refund of {money(t.refund.amount_cents)}</Link>}
            </div>
          )}
          {(t.can_cancel || t.can_dispute) && (
            <div className="actions">
              {t.can_cancel && <Button busy={busy} className="btn btn-ghost" onClick={cancel}>Cancel this {t.kind === 'deposit' ? 'deposit' : 'transfer'}</Button>}
              {t.can_dispute && <button className="btn btn-ghost" onClick={() => setDispute(true)}><Icon name="flag" />Something is wrong</button>}
            </div>
          )}
        </div>
      )}
      {dispute && t && <DisputeDialog t={t} onClose={() => setDispute(false)} onDone={() => { setDispute(false); toast('Dispute sent. We will email you when it is reviewed.'); load(); }} />}
    </div>
  );
}

function DisputeDialog({ t, onClose, onDone }: { t: Detail; onClose: () => void; onDone: () => void }) {
  const f = useForm({ reason: '' });
  return (
    <Dialog title="Dispute this payment" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api(`/transfers/${t.id}/dispute`, f.v); onDone(); }); }}>
        <p>{money(t.amount_cents)} to {t.to_name}. A staff member will look at it, usually within 2 business days.</p>
        <FormError msg={f.err} />
        <Field id="reason" label="What went wrong?" error={f.errs.reason} hint="For example: charged twice, never got the order, wrong amount.">
          <textarea className="input" rows={4} maxLength={500} {...f.bind('reason')} />
        </Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Send dispute</Button></div>
      </form>
    </Dialog>
  );
}
