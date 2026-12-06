import { Link } from 'react-router';
import { ROUTING_NUMBER } from '../../shared/schema';
import { Rules, Safety, TryAs } from './Home';

const FAQ: [string, string][] = [
  ['Is this a real bank?', 'No. CyberBank is a demo. No real money moves, and you cannot link a real bank card. It started as my master\'s project.'],
  ['What happens when a transfer needs approval?', 'The money is held in your account, so it shows as not available. When the bank approves, it moves. If the bank declines, or you cancel, the hold is released right away.'],
  ['How do disputes work?', 'Open a payment from the last 60 days and choose "Something is wrong". A staff member reviews it. If they agree, the money comes back to you, from the person you paid or from the bank.'],
  ['Why do I need a code to pay someone new?', 'If someone ever got into your session, they still could not send your money to a stranger without the code from your email.'],
  ['What can staff see?', 'Employees and managers see customers, balances and activity so they can help. Every action they take is written to an audit log that managers can read.'],
];

export default function About() {
  return (
    <div className="wrap page prose-page">
      <h1>How CyberBank works</h1>
      <p className="lead">Checking, savings and business accounts, transfers, payment requests, statements and disputes, with staff who approve large transfers.</p>

      <h2>When money moves</h2>
      <Rules />

      <h2>How your account stays safe</h2>
      <Safety />

      <h2>Questions</h2>
      <div className="faq">
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>

      <h2>Account details</h2>
      <p className="muted">Routing number <span className="num">{ROUTING_NUMBER}</span>. Account numbers are 10 digits and shown on each account.</p>

      <h2 id="try">Try it</h2>
      <TryAs />
      <p className="muted" style={{ marginTop: 16 }}>Or <Link to="/signup">open your own account</Link>. It takes about a minute.</p>
    </div>
  );
}
