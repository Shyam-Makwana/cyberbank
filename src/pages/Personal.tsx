import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { isStaff, US_STATES, type Me } from '../../shared/schema';
import { Icon, type IconName } from '../components/Icon';
import { navFor, useTheme } from '../components/Layout';
import { Badge, Button, CodeDialog, Dialog, Empty, Field, FormError, ListSkel, PageHead } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { ACCT_LABEL, ago, dateTime, phone } from '../lib/format';
import { useRequire, useSession } from '../lib/session';
import { useForm } from './Auth';

type Payee = { id: string; name: string; number: string; kind: string; nickname: string | null };

export function Payees() {
  const user = useRequire(['customer', 'merchant']);
  const { toast } = useSession();
  const [items, setItems] = useState<Payee[] | null>(null);
  const [del, setDel] = useState<Payee | null>(null);
  const load = () => api<{ items: Payee[] }>('/payees').then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  return (
    <div className="wrap page narrow">
      <PageHead title="Saved people" sub="Sending to someone saved does not need a code. Remove anyone you no longer pay." />
      {items === null ? <ListSkel n={3} /> : !items.length ? (
        <Empty icon="users" title="No one saved yet" text="When you send money to someone new, tick the box to save them."><Link to="/move" className="btn btn-primary">Send money</Link></Empty>
      ) : (
        <div className="panel">
          {items.map((p) => (
            <div key={p.id} className="req">
              <span className="avatar sm" aria-hidden="true">{p.name[0]}</span>
              <span className="act-main"><span className="act-name">{p.nickname || p.name}</span><span className="act-sub">{ACCT_LABEL[p.kind]} ending <span className="num">{p.number.slice(-4)}</span></span></span>
              <span className="req-act">
                <Link to={`/move?tab=send&to=${p.number}`} className="btn btn-ghost btn-sm">Send</Link>
                <button className="icon-btn" aria-label={`Remove ${p.name}`} onClick={() => setDel(p)}><Icon name="trash" /></button>
              </span>
            </div>
          ))}
        </div>
      )}
      {del && (
        <Dialog title={`Remove ${del.name}?`} onClose={() => setDel(null)}>
          <p>Next time you send money to them, we will ask for a code again.</p>
          <div className="actions"><button className="btn btn-ghost" onClick={() => setDel(null)}>Keep</button>
            <button className="btn btn-danger" onClick={async () => { await api(`/payees/${del.id}`, undefined, 'DELETE'); setDel(null); toast(`${del.name} removed.`); load(); }}>Remove</button></div>
        </Dialog>
      )}
    </div>
  );
}

type Note = { id: string; type: string; title: string; body: string; link: string | null; read_at: number | null; created_at: number };
const NOTE_IC: Record<string, IconName> = { request: 'receipt', paid: 'store', received: 'down', pending: 'clock', approved: 'check', declined: 'x', dispute: 'flag', security: 'lock' };

export function Notifications() {
  const user = useRequire();
  const { refreshUnread } = useSession();
  const [items, setItems] = useState<Note[] | null>(null);
  useEffect(() => {
    if (!user) return;
    api<{ items: Note[] }>('/me/notifications').then((r) => {
      setItems(r.items);
      if (r.items.some((n) => !n.read_at)) api('/me/notifications/read', {}).then(refreshUnread).catch(() => {});
    }).catch(() => setItems([]));
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  return (
    <div className="wrap page narrow">
      <PageHead title="Notifications" sub={user.is_demo ? 'Demo accounts see notifications here instead of by email.' : 'We also email you the important ones.'} />
      {items === null ? <ListSkel n={4} /> : !items.length ? <Empty icon="bell" title="You are all caught up" text="Payments, approvals and security alerts show up here." /> : (
        <div className="panel">
          {items.map((n) => {
            const inner = <>
              <span className={`act-ic${n.type === 'security' ? ' k-sec' : ''}`}><Icon name={NOTE_IC[n.type] ?? 'bell'} /></span>
              <span className="act-main"><span className="act-name">{n.title}{!n.read_at && <span className="new-dot" aria-label="New" />}</span><span className="act-sub wrap-text">{n.body}</span></span>
              <span className="act-sub nowrap">{ago(n.created_at)}</span>
            </>;
            return n.link ? <Link key={n.id} to={n.link} className={`act${n.read_at ? '' : ' unread'}`}>{inner}</Link> : <div key={n.id} className={`act${n.read_at ? '' : ' unread'}`}>{inner}</div>;
          })}
        </div>
      )}
    </div>
  );
}

type Security = { sessions: { user_agent: string | null; city: string | null; country: string | null; created_at: number; last_seen_at: number; current: boolean; active: boolean }[]; events: { action: string; created_at: number }[] };
const EVENT: Record<string, string> = { login: 'Signed in', login_failed: 'Wrong password typed', login_locked: 'Sign in paused after 5 wrong passwords', password_changed: 'Password changed', password_reset: 'Password reset by email', email_changed: 'Email changed', logout_all: 'Signed out everywhere' };

function browser(ua: string | null) {
  if (!ua) return 'Unknown browser';
  const b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${b} on ${os}` : b;
}

export function Profile() {
  const user = useRequire();
  const { setUser, toast, logout } = useSession();
  const [sec, setSec] = useState<Security | null>(null);
  const [pw, setPw] = useState(false);
  const [em, setEm] = useState(false);
  useEffect(() => { if (user) api<Security>('/me/security').then(setSec).catch(() => {}); }, [user]);
  const f = useForm({ first_name: user?.first_name ?? '', last_name: user?.last_name ?? '', business_name: user?.business_name ?? '', phone: phone(user?.phone ?? null), address: user?.address ?? '', city: user?.city ?? '', state: user?.state ?? '', zip: user?.zip ?? '' });
  if (!user) return null;
  const staff = isStaff(user.role);

  return (
    <div className="wrap page narrow">
      <PageHead title="Profile and security" />
      <section className="panel pad sec first">
        <div className="sec-head"><h2 className="h3">Sign in</h2></div>
        <dl className="facts">
          <div><dt>Email</dt><dd>{user.email}{!user.is_demo && <button className="link small" onClick={() => setEm(true)}>Change</button>}</dd></div>
          <div><dt>Password</dt><dd>{'•'.repeat(10)}{!user.is_demo && <button className="link small" onClick={() => setPw(true)}>Change</button>}</dd></div>
          <div><dt>Status</dt><dd><Badge status={user.status} /></dd></div>
        </dl>
        {user.is_demo === 1 && <p className="muted small">Demo profiles cannot change their email or password.</p>}
      </section>

      {!staff && (
        <section className="panel pad sec">
          <h2 className="h3">Your details</h2>
          <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); f.run(async () => { setUser(await api<Me>('/me', f.v, 'PATCH')); toast('Details saved.'); }); }}>
            <FormError msg={f.err} />
            {user.role === 'merchant' && <Field id="business_name" label="Business name" error={f.errs.business_name}><input className="input" {...f.bind('business_name')} /></Field>}
            <div className="grid2">
              <Field id="first_name" label="First name" error={f.errs.first_name}><input className="input" autoComplete="given-name" {...f.bind('first_name')} /></Field>
              <Field id="last_name" label="Last name" error={f.errs.last_name}><input className="input" autoComplete="family-name" {...f.bind('last_name')} /></Field>
            </div>
            <Field id="phone" label="Phone" error={f.errs.phone}><input className="input" type="tel" autoComplete="tel-national" {...f.bind('phone')} /></Field>
            <Field id="address" label="Street address" error={f.errs.address}><input className="input" autoComplete="street-address" {...f.bind('address')} /></Field>
            <div className="grid3">
              <Field id="city" label="City" error={f.errs.city}><input className="input" {...f.bind('city')} /></Field>
              <Field id="state" label="State" error={f.errs.state}><select className="input" {...f.bind('state')}><option value="">Choose</option>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field id="zip" label="ZIP code" error={f.errs.zip}><input className="input" inputMode="numeric" maxLength={5} {...f.bind('zip')} /></Field>
            </div>
            <div><Button busy={f.busy}>Save details</Button></div>
          </form>
        </section>
      )}

      <section className="panel pad sec">
        <div className="sec-head"><h2 className="h3">Where you are signed in</h2>
          <button className="btn btn-ghost btn-sm" onClick={async () => { await api('/auth/logout-all', {}); toast('Signed out everywhere.'); logout(); }}>Sign out everywhere</button></div>
        {!sec ? <ListSkel n={2} /> : (
          <ul className="plain-list">
            {sec.sessions.filter((s) => s.active).slice(0, 5).map((s, i) => (
              <li key={i}><span><strong>{browser(s.user_agent)}</strong>{s.current && <span className="badge b-note">This browser</span>}</span>
                <span className="muted small">{[s.city, s.country].filter(Boolean).join(', ') || 'Location unknown'} {'·'} {s.active ? `active ${ago(s.last_seen_at)}` : `signed in ${dateTime(s.created_at)}, ended`}</span></li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel pad sec">
        <h2 className="h3">Recent security events</h2>
        {!sec ? <ListSkel n={2} /> : !sec.events.length ? <p className="muted">No unusual activity.</p> : (
          <ul className="plain-list">{sec.events.map((e, i) => <li key={i} className="row between"><span>{EVENT[e.action] ?? e.action}</span><span className="muted small nowrap">{dateTime(e.created_at)}</span></li>)}</ul>
        )}
      </section>

      {pw && <PasswordDialog onClose={() => setPw(false)} />}
      {em && <EmailDialog onClose={() => setEm(false)} />}
    </div>
  );
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { toast } = useSession();
  const f = useForm({ current: '', next: '' });
  const [code, setCode] = useState(false);
  if (code) return <CodeDialog purpose="password" title="Confirm it is you" what="Changing your password signs out your other devices." onClose={() => setCode(false)}
    onDone={async (c) => {
      try { await api('/me/password', { ...f.v, ...c }); toast('Password changed.'); onClose(); }
      catch (e) { const x = e as ApiError; if (x.fields.current || x.fields.next) { setCode(false); f.run(async () => { throw x; }); return; } throw x; }
    }} />;
  return (
    <Dialog title="Change password" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); if (f.v.next.length < 10) f.run(async () => { throw new ApiError(422, 'VALIDATION', '', { next: 'Use at least 10 characters' }); }); else setCode(true); }}>
        <FormError msg={f.err} />
        <Field id="current" label="Current password" error={f.errs.current}><input className="input" type="password" autoComplete="current-password" {...f.bind('current')} /></Field>
        <Field id="next" label="New password" error={f.errs.next} hint="At least 10 characters."><input className="input" type="password" autoComplete="new-password" {...f.bind('next')} /></Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Continue</Button></div>
      </form>
    </Dialog>
  );
}

function EmailDialog({ onClose }: { onClose: () => void }) {
  const { toast, setUser } = useSession();
  const f = useForm({ next: '' });
  const [code, setCode] = useState(false);
  if (code) return <CodeDialog purpose="email" newEmail={f.v.next} title="Check your new email" what={`We sent a code to ${f.v.next} to make sure it is yours.`} onClose={() => setCode(false)}
    onDone={async (c) => { setUser(await api<Me>('/me/email', { next: f.v.next, ...c })); toast('Email changed.'); onClose(); }} />;
  return (
    <Dialog title="Change email" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(f.v.next)) f.run(async () => { throw new ApiError(422, 'VALIDATION', '', { next: 'Enter a valid email' }); }); else setCode(true); }}>
        <Field id="next" label="New email" error={f.errs.next}><input className="input" type="email" autoComplete="email" {...f.bind('next')} /></Field>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><Button busy={f.busy}>Send code</Button></div>
      </form>
    </Dialog>
  );
}

// Phone menu for pages that do not fit in the tab bar.
export function More() {
  const user = useRequire();
  const { logout, unread } = useSession();
  const { dark, toggle } = useTheme();
  if (!user) return null;
  const items = navFor(user).main.filter((i) => !navFor(user).tabs.some((t) => t.to === i.to));
  return (
    <div className="wrap page narrow">
      <PageHead title="More" />
      <nav className="panel more" aria-label="More">
        {items.map((i) => <NavLink key={i.to} to={i.to}><Icon name={i.icon} />{i.label}<Icon name="chevron" /></NavLink>)}
        <NavLink to="/notifications"><Icon name="bell" />Notifications{unread > 0 && <span className="pill num">{unread}</span>}<Icon name="chevron" /></NavLink>
        <NavLink to="/profile"><Icon name="user" />Profile and security<Icon name="chevron" /></NavLink>
        <NavLink to="/how-it-works"><Icon name="info" />How it works<Icon name="chevron" /></NavLink>
        <button onClick={toggle}><Icon name={dark ? 'sun' : 'moon'} />{dark ? 'Light mode' : 'Dark mode'}</button>
        <button onClick={() => logout()}><Icon name="logout" />Sign out</button>
      </nav>
    </div>
  );
}
