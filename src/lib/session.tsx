import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { LIMITS, type Me, type Role } from '../../shared/schema';
import { api, lastActive, setSignedOutHandler } from './api';

type Ctx = {
  user: Me | null | undefined;
  setUser: (u: Me | null) => void;
  unread: number;
  refreshUnread: () => void;
  toast: (msg: string) => void;
  demo: (role: Role) => Promise<Me>;
  logout: (reason?: string) => Promise<void>;
};
const C = createContext<Ctx>(null!);
export const useSession = () => useContext(C);

const WARN_MS = LIMITS.idleMs - 2 * 60_000;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null | undefined>(undefined);
  const [unread, setUnread] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [idleLeft, setIdleLeft] = useState<number | null>(null);
  const nav = useNavigate();

  useEffect(() => { api<Me | null>('/auth/me').then(setUser).catch(() => setUser(null)); }, []);

  const toast = useCallback((m: string) => {
    setMsg(m);
    setTimeout(() => setMsg((cur) => (cur === m ? null : cur)), 3600);
  }, []);

  const expire = useCallback((reason: string) => {
    setUser((u) => {
      if (u) nav(`/login?reason=${reason}&next=${encodeURIComponent(location.pathname)}`, { replace: true });
      return null;
    });
    setIdleLeft(null);
  }, [nav]);

  useEffect(() => setSignedOutHandler(() => expire('expired')), [expire]);

  const refreshUnread = useCallback(() => {
    if (!user) return setUnread(0);
    api<{ count: number }>('/me/notifications/unread').then((r) => setUnread(r.count)).catch(() => {});
  }, [user]);

  useEffect(() => {
    refreshUnread();
    if (!user) return;
    const i = setInterval(() => document.visibilityState === 'visible' && refreshUnread(), 60_000);
    return () => clearInterval(i);
  }, [user, refreshUnread]);

  // Banks sign you out after 15 quiet minutes; warn 2 minutes before.
  useEffect(() => {
    if (!user) return;
    const i = setInterval(() => {
      const idle = Date.now() - lastActive;
      if (idle >= LIMITS.idleMs) expire('idle');
      else if (idle >= WARN_MS) setIdleLeft(Math.ceil((LIMITS.idleMs - idle) / 1000));
      else setIdleLeft(null);
    }, 1000);
    return () => clearInterval(i);
  }, [user, expire]);

  const demo = async (role: Role) => {
    const u = await api<Me>('/auth/demo', { role });
    setUser(u);
    return u;
  };
  const logout = async () => {
    await api('/auth/logout', {}).catch(() => {});
    setUser(null);
    nav('/login?reason=out', { replace: true });
  };

  return (
    <C.Provider value={{ user, setUser, unread, refreshUnread, toast, demo, logout }}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
      {idleLeft !== null && (
        <div className="scrim">
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="idle-t" aria-describedby="idle-d">
            <h2 id="idle-t">Still there?</h2>
            <p id="idle-d">For your safety we will sign you out in <strong className="num">{Math.floor(idleLeft / 60)}:{String(idleLeft % 60).padStart(2, '0')}</strong>.</p>
            <div className="actions">
              <button className="btn btn-ghost" onClick={() => logout()}>Sign out</button>
              <button className="btn btn-primary" autoFocus onClick={() => api('/auth/ping', {}).then(() => setIdleLeft(null)).catch(() => {})}>Stay signed in</button>
            </div>
          </div>
        </div>
      )}
    </C.Provider>
  );
}

// Sends signed out visitors to sign in, then back. Optionally limits a page to some roles.
export function useRequire(roles?: Role[]) {
  const { user } = useSession();
  const nav = useNavigate();
  useEffect(() => {
    if (user === null) nav(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    else if (user && roles && !roles.includes(user.role)) nav(user.role === 'employee' || user.role === 'manager' ? '/staff' : '/home', { replace: true });
  }, [user, nav, roles]);
  return user && (!roles || roles.includes(user.role)) ? user : null;
}
