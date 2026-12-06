import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { isStaff, US_STATES, type Me } from '../../shared/schema';
import { Button, DemoCode, Field, FormError } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { useSession } from '../lib/session';

type Code = { challenge: string; sent_to: string; demo_code?: string };
type Mode = 'login' | 'signup' | 'forgot' | 'reset';

export function useForm<T extends Record<string, string>>(init: T) {
  const [v, setV] = useState(init);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bind = (k: keyof T & string) => ({
    id: k, name: k, value: v[k], 'aria-invalid': !!errs[k] || undefined, 'aria-describedby': errs[k] ? `${k}-err` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setV((o) => ({ ...o, [k]: e.target.value })); if (errs[k]) setErrs((o) => ({ ...o, [k]: '' })); },
  });
  const run = async (f: () => Promise<void>) => {
    setBusy(true); setErr(null); setErrs({});
    try { await f(); } catch (e) {
      const x = e as ApiError;
      setErrs(x.fields ?? {});
      if (!x.fields || !Object.keys(x.fields).length || x.code !== 'VALIDATION') setErr(x.message);
    } finally { setBusy(false); }
  };
  return { v, setV, errs, err, setErr, busy, bind, run };
}

const REASON: Record<string, string> = {
  idle: 'You were signed out after 15 minutes with no activity.',
  expired: 'Your session ended. Please sign in again.',
  out: 'You are signed out.',
};

function CodeStep({ code, onBack }: { code: Code; onBack: () => void }) {
  const { setUser } = useSession();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [c, setC] = useState(code);
  const f = useForm({ code: '' });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    f.run(async () => {
      const u = await api<Me>('/auth/verify', { challenge: c.challenge, code: f.v.code.trim() });
      setUser(u);
      const next = params.get('next');
      nav(next && next.startsWith('/') && !next.startsWith('//') ? next : isStaff(u.role) ? '/staff' : '/home', { replace: true });
    });
  };
  const resend = () => f.run(async () => { setC(await api<Code>('/auth/resend', { challenge: c.challenge })); f.setV({ code: '' }); });
  return (
    <form onSubmit={submit} className="stack" noValidate>
      <h1>Check your email</h1>
      <p className="muted">We sent a 6 digit code to <strong>{c.sent_to}</strong>. It works for 10 minutes.</p>
      {c.demo_code && <DemoCode code={c.demo_code} />}
      <FormError msg={f.err} />
      <Field id="code" label="Code" error={f.errs.code}>
        <input className="input code-input num" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus {...f.bind('code')} />
      </Field>
      <Button busy={f.busy} className="btn btn-primary btn-block">Sign in</Button>
      <div className="row between small">
        <button type="button" className="link" onClick={onBack}>Use a different email</button>
        <button type="button" className="link" onClick={resend}>Send a new code</button>
      </div>
    </form>
  );
}

function Login() {
  const [params] = useSearchParams();
  const [code, setCode] = useState<Code | null>(null);
  const f = useForm({ email: '', password: '' });
  if (code) return <CodeStep code={code} onBack={() => setCode(null)} />;
  const reason = REASON[params.get('reason') ?? ''];
  return (
    <form onSubmit={(e) => { e.preventDefault(); f.run(async () => setCode(await api<Code>('/auth/login', f.v))); }} className="stack" noValidate>
      <h1>Sign in</h1>
      {reason && <div className="alert alert-info"><span>{reason}</span></div>}
      <FormError msg={f.err} />
      <Field id="email" label="Email" error={f.errs.email}><input className="input" type="email" autoComplete="username" {...f.bind('email')} /></Field>
      <Field id="password" label="Password" error={f.errs.password}><input className="input" type="password" autoComplete="current-password" {...f.bind('password')} /></Field>
      <Button busy={f.busy} className="btn btn-primary btn-block">Continue</Button>
      <div className="row between small"><Link to="/forgot">Forgot password?</Link><Link to="/signup">Open an account</Link></div>
      <p className="muted small center">Just looking? <Link to="/#try">Try the demo</Link> without signing up.</p>
    </form>
  );
}

function Signup() {
  const [code, setCode] = useState<Code | null>(null);
  const f = useForm({ role: 'customer', first_name: '', last_name: '', business_name: '', email: '', password: '', phone: '', address: '', city: '', state: '', zip: '' });
  if (code) return <CodeStep code={code} onBack={() => setCode(null)} />;
  const merchant = f.v.role === 'merchant';
  return (
    <form onSubmit={(e) => { e.preventDefault(); f.run(async () => setCode(await api<Code>('/auth/signup', f.v))); }} className="stack" noValidate>
      <h1>Open an account</h1>
      <p className="muted">You get a free {merchant ? 'business' : 'checking'} account. This is a demo bank, so no real money is involved.</p>
      <fieldset className="seg-field">
        <legend>Account for</legend>
        <div className="seg">
          {[['customer', 'Me'], ['merchant', 'My business']].map(([k, l]) => (
            <label key={k} className={f.v.role === k ? 'on' : ''}><input type="radio" name="role" value={k} checked={f.v.role === k} onChange={() => f.setV((o) => ({ ...o, role: k }))} />{l}</label>
          ))}
        </div>
      </fieldset>
      <FormError msg={f.err} />
      {merchant && <Field id="business_name" label="Business name" error={f.errs.business_name}><input className="input" autoComplete="organization" {...f.bind('business_name')} /></Field>}
      <div className="grid2">
        <Field id="first_name" label={merchant ? 'Your first name' : 'First name'} error={f.errs.first_name}><input className="input" autoComplete="given-name" {...f.bind('first_name')} /></Field>
        <Field id="last_name" label={merchant ? 'Your last name' : 'Last name'} error={f.errs.last_name}><input className="input" autoComplete="family-name" {...f.bind('last_name')} /></Field>
      </div>
      <Field id="email" label="Email" error={f.errs.email} hint="We send your sign in codes here."><input className="input" type="email" autoComplete="email" {...f.bind('email')} /></Field>
      <Field id="password" label="Password" error={f.errs.password} hint="At least 10 characters. A short sentence works well."><input className="input" type="password" autoComplete="new-password" {...f.bind('password')} /></Field>
      <Field id="phone" label="Phone" error={f.errs.phone}><input className="input" type="tel" autoComplete="tel-national" placeholder="512 555 0100" {...f.bind('phone')} /></Field>
      <Field id="address" label="Street address" error={f.errs.address}><input className="input" autoComplete="street-address" {...f.bind('address')} /></Field>
      <div className="grid3">
        <Field id="city" label="City" error={f.errs.city}><input className="input" autoComplete="address-level2" {...f.bind('city')} /></Field>
        <Field id="state" label="State" error={f.errs.state}>
          <select className="input" autoComplete="address-level1" {...f.bind('state')}><option value="">Choose</option>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field id="zip" label="ZIP code" error={f.errs.zip}><input className="input" inputMode="numeric" autoComplete="postal-code" maxLength={5} {...f.bind('zip')} /></Field>
      </div>
      <Button busy={f.busy} className="btn btn-primary btn-block">Open account</Button>
      <p className="muted small center">Already have one? <Link to="/login">Sign in</Link></p>
    </form>
  );
}

function Forgot() {
  const [sent, setSent] = useState(false);
  const f = useForm({ email: '' });
  if (sent) return (
    <div className="stack">
      <h1>Check your email</h1>
      <p className="muted">If <strong>{f.v.email}</strong> has a CyberBank account, we sent a link to choose a new password. It works for 1 hour.</p>
      <Link to="/login" className="btn btn-ghost btn-block">Back to sign in</Link>
    </div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api('/auth/forgot', f.v); setSent(true); }); }} className="stack" noValidate>
      <h1>Reset your password</h1>
      <p className="muted">Enter your email and we will send you a link. Demo accounts do not need a password.</p>
      <FormError msg={f.err} />
      <Field id="email" label="Email" error={f.errs.email}><input className="input" type="email" autoComplete="email" {...f.bind('email')} /></Field>
      <Button busy={f.busy} className="btn btn-primary btn-block">Send reset link</Button>
      <p className="muted small center"><Link to="/login">Back to sign in</Link></p>
    </form>
  );
}

function Reset() {
  const { token = '' } = useParams();
  const nav = useNavigate();
  const { toast } = useSession();
  const f = useForm({ password: '' });
  return (
    <form onSubmit={(e) => { e.preventDefault(); f.run(async () => { await api('/auth/reset', { token, password: f.v.password }); toast('Password changed. Sign in with the new one.'); nav('/login'); }); }} className="stack" noValidate>
      <h1>Choose a new password</h1>
      <p className="muted">This signs you out everywhere else.</p>
      <FormError msg={f.err} />
      <Field id="password" label="New password" error={f.errs.password} hint="At least 10 characters."><input className="input" type="password" autoComplete="new-password" {...f.bind('password')} /></Field>
      <Button busy={f.busy} className="btn btn-primary btn-block">Save password</Button>
    </form>
  );
}

export default function Auth({ mode }: { mode: Mode }) {
  return (
    <div className="wrap page auth">
      <div className={`auth-card${mode === 'signup' ? ' wide' : ''}`}>
        {mode === 'login' ? <Login /> : mode === 'signup' ? <Signup /> : mode === 'forgot' ? <Forgot /> : <Reset />}
      </div>
    </div>
  );
}
