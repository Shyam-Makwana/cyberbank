import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { isStaff, type Me } from '../../shared/schema';
import { useSession } from '../lib/session';
import { Icon, Logo, type IconName } from './Icon';
import { Skel } from './ui';

export function useTheme() {
  const [theme, setTheme] = useState<string | undefined>(() => document.documentElement.dataset.theme);
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('cb-theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  return { dark, toggle };
}

type Item = { to: string; label: string; icon: IconName; end?: boolean };

export function navFor(u: Me): { main: Item[]; tabs: Item[] } {
  if (isStaff(u.role)) {
    const main: Item[] = [
      { to: '/staff', label: 'Overview', icon: 'grid', end: true },
      { to: '/staff/approvals', label: 'Approvals', icon: 'check' },
      { to: '/staff/disputes', label: 'Disputes', icon: 'flag' },
      { to: '/staff/customers', label: 'Customers', icon: 'users' },
      ...(u.role === 'manager' ? [{ to: '/staff/audit', label: 'Audit log', icon: 'shield' as const }] : []),
    ];
    return { main, tabs: [...main.slice(0, 4), { to: '/more', label: 'More', icon: 'more' }] };
  }
  const main: Item[] = [
    { to: '/home', label: 'Home', icon: 'home' },
    { to: '/activity', label: 'Activity', icon: 'list' },
    { to: '/move', label: 'Move money', icon: 'send' },
    { to: '/requests', label: u.role === 'merchant' ? 'Get paid' : 'Requests', icon: 'receipt' },
    { to: '/statements', label: 'Statements', icon: 'doc' },
    { to: '/payees', label: 'Saved people', icon: 'users' },
  ];
  return { main, tabs: [main[0], main[1], { to: '/move', label: 'Move', icon: 'send' }, main[3], { to: '/more', label: 'More', icon: 'more' }] };
}

const ROLE: Record<string, string> = { customer: 'Customer', merchant: 'Merchant', employee: 'Employee', manager: 'Manager' };
export const displayName = (u: Me) => u.business_name ?? `${u.first_name} ${u.last_name}`;

export default function Layout() {
  const { user, unread, logout } = useSession();
  const { dark, toggle } = useTheme();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const nav = user ? navFor(user) : null;
  const themeBtn = <button className="icon-btn" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={dark ? 'sun' : 'moon'} /></button>;
  const bell = <Link to="/notifications" className="icon-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}><Icon name="bell" />{unread > 0 && <span className="dot num">{unread > 9 ? '9+' : unread}</span>}</Link>;

  return (
    <div className={`shell${nav ? ' signed-in' : ''}`}>
      <a href="#main" className="skip">Skip to content</a>
      {nav && user && (
        <aside className="side" aria-label="Sidebar">
          <Link to={isStaff(user.role) ? '/staff' : '/home'} className="brand"><Logo />CyberBank</Link>
          <nav aria-label="Main" className="side-nav">
            {nav.main.map((i) => <NavLink key={i.to} to={i.to} end={i.end}><Icon name={i.icon} />{i.label}</NavLink>)}
          </nav>
          <div className="side-foot">
            <NavLink to="/notifications"><Icon name="bell" />Notifications{unread > 0 && <span className="pill num">{unread}</span>}</NavLink>
            <NavLink to="/profile"><Icon name="user" />Profile and security</NavLink>
            <div className="side-user">
              <span className="avatar" aria-hidden="true">{(user.business_name ?? user.first_name)[0]}</span>
              <span className="side-who"><strong>{displayName(user)}</strong><span>{ROLE[user.role]}</span></span>
              <button className="icon-btn" onClick={() => logout()} aria-label="Sign out" title="Sign out"><Icon name="logout" /></button>
            </div>
          </div>
        </aside>
      )}
      <div className="col">
        <header className="top">
          <div className="wrap top-in">
            <Link to={user ? (isStaff(user.role) ? '/staff' : '/home') : '/'} className="brand top-brand"><Logo />CyberBank</Link>
            <div className="top-actions">
              {themeBtn}
              {user ? bell : user === null && (
                <><Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link><Link to="/signup" className="btn btn-primary btn-sm hide-xs">Open an account</Link></>
              )}
            </div>
          </div>
        </header>
        {user?.is_demo === 1 && (
          <div className="demo-bar"><div className="wrap">
            <span>Demo data. You are {displayName(user)}, {ROLE[user.role].toLowerCase()}. It resets every night.</span>
            <Link to="/#try">Switch role</Link>
          </div></div>
        )}
        {user?.status === 'frozen' && <div className="hold-bar"><div className="wrap">Your profile is on hold. You can see your accounts but cannot move money. Contact us to fix this.</div></div>}
        <main id="main" tabIndex={-1}>
          <Suspense fallback={<div className="wrap page"><Skel h={32} w="40%" /><Skel h={120} /></div>}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="foot">
          <div className="wrap foot-in">
            <p>CyberBank is a demo bank. No real money moves. Started as my master's project.</p>
            <nav aria-label="Footer">
              <Link to="/how-it-works">How it works</Link>
              <a href="mailto:hello@shyammakwana.com">Contact</a>
              <a href="https://github.com/Shyam-Makwana/cyberbank" target="_blank" rel="noreferrer">GitHub</a>
            </nav>
          </div>
        </footer>
      </div>
      {nav && (
        <nav className="tabbar" aria-label="Main">
          {nav.tabs.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={i.to === '/move' ? 'tab-move' : undefined}><Icon name={i.icon} />{i.label}</NavLink>)}
        </nav>
      )}
    </div>
  );
}
