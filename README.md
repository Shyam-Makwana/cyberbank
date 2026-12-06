# CyberBank

Live at [cyberbank.shyammakwana.com](https://cyberbank.shyammakwana.com)

CyberBank is a small online bank that follows real banking rules. You can open checking and savings accounts, send money, pay requests from local shops, download statements and dispute a charge. Large transfers wait for a bank employee or manager to approve them, and every step is written to an audit log.

It started as my master's project. No real money moves.

## Try it

Open the site and pick a role under "Try it as anyone". No sign up needed, and the demo data resets every night.

* Alex Rivera, a customer: send money, pay a bakery's request, dispute a double charge
* Maple Street Bakery, a merchant: ask customers to pay you
* Jordan Lee, an employee: approve transfers over $1,000 and settle disputes
* Priya Shah, a manager: approve transfers over $10,000, put a profile on hold, read the audit log

Demo accounts do not get email, so codes are shown on screen.

## The rules

* Up to $1,000 arrives right away
* $1,000 to $10,000 is checked by an employee first, and over $10,000 by a manager
* Check deposits over $2,000 are reviewed
* You can send up to $25,000 a day
* Payments can be disputed within 60 days

Money waiting for approval is held in your account, so you cannot spend it twice. If the bank declines or you cancel, the hold is released.

## Keeping accounts safe

* Sign in with your password, then a 6 digit code from your email
* A fresh code is needed to pay someone new, pay a request, or change your email or password
* Sign in pauses for 15 minutes after 5 wrong passwords
* You are signed out after 15 minutes with no activity
* An email goes out when someone signs in from a new browser

Balances are kept in whole cents, and the database itself refuses any change that would take an account below zero. That means two clicks at the same time cannot spend the same money.

## What is inside

* React and Vite for the app
* Cloudflare Workers with Hono for the API
* Cloudflare D1 for the database
* Brevo for emails

## Run it locally

You need Node 24.

```
npm install
npm run db:migrate
npm run dev
```

Put `DEV_SHOW_CODES=1` in a `.dev.vars` file to see sign in codes on screen instead of by email.

## Deploy

```
npm run db:migrate:remote
npm run deploy
```
