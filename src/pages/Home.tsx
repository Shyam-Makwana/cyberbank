import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { isStaff, type Role } from '../../shared/schema';
import { Icon, type IconName } from '../components/Icon';
import { Guilloche, Spinner } from '../components/ui';
import { useSession } from '../lib/session';

const ROLES: { role: Role; name: string; who: string; icon: IconName; tries: string }[] = [
  { role: 'customer', name: 'Alex Rivera', who: 'Customer', icon: 'user', tries: 'Send money, pay a bakery request, and dispute a charge.' },
  { role: 'merchant', name: 'Maple Street Bakery', who: 'Merchant', icon: 'store', tries: 'Ask customers to pay you and watch payments land.' },
  { role: 'employee', name: 'Jordan Lee', who: 'Employee', icon: 'check', tries: 'Approve transfers over $1,000 and settle disputes.' },
  { role: 'manager', name: 'Priya Shah', who: 'Manager', icon: 'shield', tries: 'Approve over $10,000, put a profile on hold, read the audit log.' },
];

export function TryAs() {
  const { demo, toast } = useSession();
  const nav = useNavigate();
  const [busy, setBusy] = useState<Role | null>(null);
  const start = async (role: Role) => {
    setBusy(role);
    try {
      await demo(role);
      nav(isStaff(role) ? '/staff' : '/home');
    } catch (e) { toast((e as Error).message); } finally { setBusy(null); }
  };
  return (
    <div className="roles">
      {ROLES.map((r) => (
        <button key={r.role} className="role" onClick={() => start(r.role)} disabled={!!busy}>
          <span className="role-ic">{busy === r.role ? <Spinner /> : <Icon name={r.icon} />}</span>
          <span className="role-who">{r.who}</span>
          <strong>{r.name}</strong>
          <span className="muted">{r.tries}</span>
          <span className="role-go">Try as {r.name.split(' ')[0]}<Icon name="chevron" /></span>
        </button>
      ))}
    </div>
  );
}

export function Rules() {
  return (
    <dl className="rates">
      <div><dt>Send up to $1,000</dt><dd>Arrives right away</dd></div>
      <div><dt>$1,000 to $10,000</dt><dd>An employee checks it first, usually within a few hours</dd></div>
      <div><dt>Over $10,000</dt><dd>A manager checks it first</dd></div>
      <div><dt>Check deposits over $2,000</dt><dd>Reviewed before the money is available</dd></div>
      <div><dt>Daily sending limit</dt><dd className="num">$25,000</dd></div>
      <div><dt>Disputes</dt><dd>Within 60 days of a payment</dd></div>
    </dl>
  );
}

export function Safety() {
  const items: [IconName, string, string][] = [
    ['lock', 'Two step sign in', 'Your password, then a 6 digit code sent to your email.'],
    ['shield', 'A code for new people', 'Sending to someone new, or paying a request, needs a fresh code.'],
    ['clock', 'Quiet sign out', 'After 15 minutes with no activity, you are signed out.'],
    ['bell', 'New browser alerts', 'We email you when someone signs in from a browser we have not seen.'],
  ];
  return (
    <ul className="safety">
      {items.map(([ic, t, d]) => <li key={t}><span className="safety-ic"><Icon name={ic} /></span><div><strong>{t}</strong><p className="muted">{d}</p></div></li>)}
    </ul>
  );
}

export default function Home() {
  const { user } = useSession();
  return (
    <div className="landing">
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>A small online bank that follows real banking rules.</h1>
          <p className="lead">Open checking and savings, send money, pay local shops, and dispute a charge. Large transfers wait for a real approval, and every step leaves a record.</p>
          <div className="row gap">
            {user ? <Link to={isStaff(user.role) ? '/staff' : '/home'} className="btn btn-primary btn-lg">Go to your accounts</Link>
              : <a href="#try" className="btn btn-primary btn-lg">Try the demo</a>}
            {!user && <Link to="/signup" className="btn btn-ghost btn-lg">Open an account</Link>}
          </div>
        </div>
        <div className="hero-note" aria-hidden="true">
          <div className="note">
            <Guilloche />
            <div className="note-top"><span>Checking</span><span className="num">&bull;&bull;&bull;&bull; 4821</span></div>
            <div className="note-bal num">$3,214.60</div>
            <div className="note-sub">Available balance</div>
          </div>
          <ul className="hero-ledger">
            <li><span>Maple Street Bakery</span><span className="num">&minus;$18.40</span></li>
            <li><span>Payroll, Northwind Labs</span><span className="num in">+$2,150.00</span></li>
            <li><span>Sam Chen <span className="badge b-brass">Waiting for approval</span></span><span className="num">&minus;$1,250.00</span></li>
          </ul>
        </div>
      </section>

      <section id="try" className="band">
        <div className="wrap">
          <h2>Try it as anyone</h2>
          <p className="muted section-sub">Each role has three months of history and something waiting for you. No sign up needed. Demo data resets every night.</p>
          <TryAs />
        </div>
      </section>

      <section className="wrap split">
        <div>
          <h2>When money moves</h2>
          <p className="muted section-sub">The same limits apply to everyone, and you always see why a transfer is waiting.</p>
          <Rules />
        </div>
        <div>
          <h2>How your account stays safe</h2>
          <p className="muted section-sub">Built in from the first sign in.</p>
          <Safety />
        </div>
      </section>
    </div>
  );
}
