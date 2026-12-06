import { lazy, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import '@fontsource-variable/public-sans';
import './styles.css';
import { SessionProvider } from './lib/session';
import Layout from './components/Layout';
import Home from './pages/Home';

const Auth = lazy(() => import('./pages/Auth'));
const About = lazy(() => import('./pages/About'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Account = lazy(() => import('./pages/Account'));
const Activity = lazy(() => import('./pages/Activity'));
const TransferDetail = lazy(() => import('./pages/Activity').then((m) => ({ default: m.TransferDetail })));
const Move = lazy(() => import('./pages/Move'));
const Requests = lazy(() => import('./pages/Requests'));
const Statements = lazy(() => import('./pages/Statements'));
const Payees = lazy(() => import('./pages/Personal').then((m) => ({ default: m.Payees })));
const Notifications = lazy(() => import('./pages/Personal').then((m) => ({ default: m.Notifications })));
const Profile = lazy(() => import('./pages/Personal').then((m) => ({ default: m.Profile })));
const More = lazy(() => import('./pages/Personal').then((m) => ({ default: m.More })));
const StaffHome = lazy(() => import('./pages/Staff').then((m) => ({ default: m.StaffHome })));
const Approvals = lazy(() => import('./pages/Staff').then((m) => ({ default: m.Approvals })));
const Disputes = lazy(() => import('./pages/Staff').then((m) => ({ default: m.Disputes })));
const Customers = lazy(() => import('./pages/Staff').then((m) => ({ default: m.Customers })));
const CustomerDetail = lazy(() => import('./pages/Staff').then((m) => ({ default: m.CustomerDetail })));
const AuditLog = lazy(() => import('./pages/Staff').then((m) => ({ default: m.AuditLog })));
const NotFound = lazy(() => import('./pages/NotFound'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="how-it-works" element={<About />} />
            <Route path="login" element={<Auth mode="login" />} />
            <Route path="signup" element={<Auth mode="signup" />} />
            <Route path="forgot" element={<Auth mode="forgot" />} />
            <Route path="reset/:token" element={<Auth mode="reset" />} />
            <Route path="home" element={<Dashboard />} />
            <Route path="accounts/:id" element={<Account />} />
            <Route path="activity" element={<Activity />} />
            <Route path="activity/:id" element={<TransferDetail />} />
            <Route path="move" element={<Move />} />
            <Route path="requests" element={<Requests />} />
            <Route path="statements" element={<Statements />} />
            <Route path="payees" element={<Payees />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
            <Route path="security" element={<Profile />} />
            <Route path="more" element={<More />} />
            <Route path="staff" element={<StaffHome />} />
            <Route path="staff/approvals" element={<Approvals />} />
            <Route path="staff/disputes" element={<Disputes />} />
            <Route path="staff/customers" element={<Customers />} />
            <Route path="staff/customers/:id" element={<CustomerDetail />} />
            <Route path="staff/audit" element={<AuditLog />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);
