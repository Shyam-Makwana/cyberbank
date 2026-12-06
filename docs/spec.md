# CyberBank spec

A demo online bank. Fake money only. The point is to show careful security and clear money flows.

## Roles
* **Customer**: checking and savings accounts, move money, pay merchants, raise disputes.
* **Merchant**: a business account, request payments from customers, see incoming payments.
* **Employee**: approves large transfers and deposits, handles disputes, looks up customers.
* **Manager**: everything an employee can do, plus very large approvals, freezing users and the audit log.

Staff accounts are seeded, never self signup. Signup creates a customer or a merchant.

## Money rules
* Amounts are stored as whole cents. Balances never go below zero.
* Every completed transaction writes ledger entries and updates balances in one D1 batch, guarded so double clicks and races cannot spend twice.
* Account numbers are 10 digits, unique. Routing number is a fixed fake one.
* Kinds of money movement:
  * **Move between my accounts**: instant.
  * **Send to someone** (by email or account number): instant up to $1,000. Above $1,000 waits for an employee. Above $10,000 waits for a manager. Money is held (taken from available balance) while it waits.
  * **Deposit** (simulated check or cash): instant up to $2,000, else waits for an employee.
  * **Withdraw** (simulated): instant, needs enough balance.
  * **Pay a merchant request**: customer approves with a code.
* Daily send limit $25,000 per customer.
* Staff can approve or decline with a reason. Declined holds are released.

## Security
* Passwords: PBKDF2 SHA256, 100k rounds. Min 10 chars, checked against a short common list.
* Sign in is two steps: password, then a 6 digit code by email. Codes last 10 minutes, 5 tries, stored hashed.
* A code is also needed to send money to someone new, pay a request, change email or password.
* Demo accounts never get email; the code is shown on screen in a "Demo code" note.
* 5 wrong passwords lock sign in for 15 minutes and send an email.
* Sessions: HttpOnly cookie, 12 hour max, sign out after 15 minutes idle with a warning first.
* Security page: recent sign ins (time, browser, city/country from Cloudflare), sign out everywhere.
* Email alert on sign in from a new browser.
* Every sensitive action goes to an audit log.
* CSRF header + origin check, rate limits, strict security headers (CSP, no framing).
* Staff can freeze a user: they can sign in and see, but cannot move money.

## Merchants
* Request a payment from a customer by email with amount and note.
* Customer sees it in their inbox, pays (with code) or declines.
* Merchant sees requests (pending, paid, declined) and incoming payments.

## Disputes
* Customer can dispute a completed payment or transfer within 60 days, with a reason.
* Employee reviews: refund (reverse the money if the other side has it, otherwise bank covers it) or deny with a reason.

## Other features
* Dashboard: total balance, accounts, recent activity, things that need you.
* Activity: search and filter by account, type, date. Each item has a detail page.
* Statements: pick a month, see a printable statement, download CSV.
* Saved payees.
* Notifications inbox, email for important ones.
* Profile: name, phone, address. Email change needs a code.
* Close an account (balance must be zero).
* Staff: approval queue, disputes, customer search and detail, freeze, audit log (manager).

## Demo
* "Try as customer / merchant / employee / manager" with no signup.
* Seeded people, three months of history, pending approvals, an open dispute and a payment request.
* Demo data resets every night. Visitors' own signups are kept.
