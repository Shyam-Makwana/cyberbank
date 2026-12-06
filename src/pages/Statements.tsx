import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ROUTING_NUMBER, type Account, type Activity } from '../../shared/schema';
import { Icon } from '../components/Icon';
import { displayName } from '../components/Layout';
import { Empty, PageHead, Skel } from '../components/ui';
import { api } from '../lib/api';
import { acctName, ACCT_LABEL, KIND_LABEL, money, shortDate, signed } from '../lib/format';
import { useRequire } from '../lib/session';
import { useAccounts } from './Dashboard';

type Statement = { account: Account; month: string; opening_cents: number; closing_cents: number; money_in: number; money_out: number; items: Activity[] };

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (k: string) => new Date(`${k}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export default function Statements() {
  const user = useRequire(['customer', 'merchant']);
  const [params, setParams] = useSearchParams();
  const { data } = useAccounts();
  const [st, setSt] = useState<Statement | null>(null);
  const account = params.get('account') ?? data?.items[0]?.id ?? '';
  const acct = data?.items.find((a) => a.id === account);
  const months = useMemo(() => {
    if (!acct) return [];
    const out: string[] = [];
    const d = new Date(); d.setDate(1);
    const start = new Date(acct.created_at); start.setDate(1); start.setHours(0, 0, 0, 0);
    while (d >= start && out.length < 12) { out.push(monthKey(d)); d.setMonth(d.getMonth() - 1); }
    return out;
  }, [acct]);
  const month = params.get('month') && months.includes(params.get('month')!) ? params.get('month')! : months[0];

  useEffect(() => {
    if (!account || !month) return;
    setSt(null);
    api<Statement>(`/statements?account=${account}&month=${month}`).then(setSt).catch(() => {});
  }, [account, month]);
  if (!user) return null;
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); if (k === 'account') p.delete('month'); setParams(p, { replace: true }); };

  const csv = () => {
    if (!st) return;
    const rows = [['Date', 'Description', 'Type', 'Amount', 'Balance'], ...st.items.map((i) => [new Date(i.created_at).toISOString().slice(0, 10), i.counterparty ?? '', KIND_LABEL[i.kind], (i.signed_cents / 100).toFixed(2), ((i.balance_after ?? 0) / 100).toFixed(2)])];
    const text = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = `cyberbank-${st.account.number.slice(-4)}-${st.month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="wrap page">
      <PageHead title="Statements" sub="One statement per account per month. Print it or download it for a spreadsheet." />
      <div className="filters no-print">
        <select className="input select-sm" aria-label="Account" value={account} onChange={(e) => set('account', e.target.value)}>
          {data?.items.map((a) => <option key={a.id} value={a.id}>{acctName(a)}</option>)}
        </select>
        <select className="input select-sm" aria-label="Month" value={month ?? ''} onChange={(e) => set('month', e.target.value)}>
          {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
        </select>
        <span className="grow" />
        <button className="btn btn-ghost btn-sm" onClick={() => window.print()} disabled={!st}><Icon name="print" />Print</button>
        <button className="btn btn-ghost btn-sm" onClick={csv} disabled={!st}><Icon name="download" />CSV</button>
      </div>
      {!st ? <div className="statement"><Skel h={28} w="40%" /><Skel h={80} /><Skel h={200} /></div> : (
        <article className="statement">
          <header className="st-head">
            <div><strong className="st-bank">CyberBank</strong><span className="muted small">Demo bank. Routing <span className="num">{ROUTING_NUMBER}</span></span></div>
            <div className="st-to"><strong>{displayName(user)}</strong>{user.address && <span>{user.address}</span>}{user.city && <span>{user.city}, {user.state} {user.zip}</span>}</div>
          </header>
          <div className="st-title">
            <h2>{monthName(st.month)}</h2>
            <span className="muted">{ACCT_LABEL[st.account.kind]} account <span className="num">{st.account.number}</span></span>
          </div>
          <dl className="st-sum">
            <div><dt>Opening balance</dt><dd className="num">{money(st.opening_cents)}</dd></div>
            <div><dt>Money in</dt><dd className="num in">+{money(st.money_in)}</dd></div>
            <div><dt>Money out</dt><dd className="num">{'−'}{money(st.money_out)}</dd></div>
            <div className="st-close"><dt>Closing balance</dt><dd className="num">{money(st.closing_cents)}</dd></div>
          </dl>
          {st.items.length ? (
            <div className="table-wrap">
              <table className="table st-table">
                <thead><tr><th scope="col">Date</th><th scope="col">Description</th><th scope="col" className="r">Amount</th><th scope="col" className="r st-bal">Balance</th></tr></thead>
                <tbody>
                  {st.items.map((i) => (
                    <tr key={i.id}>
                      <td className="num nowrap">{shortDate(i.created_at)}</td>
                      <td>{i.counterparty}<span className="muted small block">{KIND_LABEL[i.kind]}{i.memo ? `, ${i.memo}` : ''}</span></td>
                      <td className={`num r nowrap${i.signed_cents > 0 ? ' in' : ''}`}>{signed(i.signed_cents)}</td>
                      <td className="num r nowrap st-bal">{i.balance_after !== null ? money(i.balance_after) : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty icon="doc" title="No activity this month" text="The balance stayed the same." />}
          <p className="muted small st-foot">Pending transfers are not included until they complete. Generated {shortDate(Date.now())}.</p>
        </article>
      )}
    </div>
  );
}
