-- Money is always whole cents. CHECK constraints make D1 abort a whole batch
-- that would overdraw an account, so races and double clicks cannot spend twice.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'merchant', 'employee', 'manager', 'system')),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  business_name TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,            -- sha256 of the cookie token
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT,
  user_agent TEXT,
  city TEXT,
  country TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ended_at INTEGER
);
CREATE INDEX sessions_user ON sessions(user_id, created_at DESC);

CREATE TABLE codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  context TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX codes_user ON codes(user_id, created_at DESC);

CREATE TABLE password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  number TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('checking', 'savings', 'business', 'reserve')),
  nickname TEXT,
  balance_cents INTEGER NOT NULL DEFAULT 0,
  held_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at INTEGER NOT NULL,
  closed_at INTEGER,
  CHECK (held_cents >= 0 AND balance_cents >= held_cents)
);
CREATE INDEX accounts_user ON accounts(user_id);

CREATE TABLE transfers (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('internal', 'send', 'deposit', 'withdraw', 'payment', 'refund')),
  from_account_id TEXT REFERENCES accounts(id),
  to_account_id TEXT REFERENCES accounts(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  memo TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'declined', 'cancelled')),
  needs TEXT CHECK (needs IN ('employee', 'manager')),
  created_by TEXT NOT NULL REFERENCES users(id),
  decided_by TEXT REFERENCES users(id),
  decided_at INTEGER,
  decline_reason TEXT,
  request_id TEXT,
  reverses_id TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX transfers_from ON transfers(from_account_id, created_at DESC);
CREATE INDEX transfers_to ON transfers(to_account_id, created_at DESC);
CREATE INDEX transfers_pending ON transfers(status, needs, created_at) WHERE status = 'pending';
-- A payment request can be paid once and a transfer refunded once; a second try aborts its batch.
CREATE UNIQUE INDEX transfers_one_per_request ON transfers(request_id) WHERE request_id IS NOT NULL;
CREATE UNIQUE INDEX transfers_one_refund ON transfers(reverses_id) WHERE reverses_id IS NOT NULL;

-- One row per settled transfer. A second settle attempt hits the primary key and aborts its batch.
CREATE TABLE settlements (
  transfer_id TEXT PRIMARY KEY REFERENCES transfers(id),
  outcome TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE ledger (
  id TEXT PRIMARY KEY,
  transfer_id TEXT NOT NULL REFERENCES transfers(id),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  amount_cents INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (transfer_id, account_id)
);
CREATE INDEX ledger_account ON ledger(account_id, created_at DESC);

CREATE TABLE payees (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  nickname TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, account_id)
);

CREATE TABLE payment_requests (
  id TEXT PRIMARY KEY,
  merchant_id TEXT NOT NULL REFERENCES users(id),
  merchant_account_id TEXT NOT NULL REFERENCES accounts(id),
  customer_id TEXT NOT NULL REFERENCES users(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  note TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'declined', 'cancelled')),
  transfer_id TEXT REFERENCES transfers(id),
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX requests_customer ON payment_requests(customer_id, created_at DESC);
CREATE INDEX requests_merchant ON payment_requests(merchant_id, created_at DESC);

CREATE TABLE disputes (
  id TEXT PRIMARY KEY,
  transfer_id TEXT NOT NULL REFERENCES transfers(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'refunded', 'denied')),
  resolution_note TEXT,
  decided_by TEXT REFERENCES users(id),
  refund_id TEXT,
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE UNIQUE INDEX disputes_one_per_transfer ON disputes(transfer_id);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  email_status TEXT NOT NULL DEFAULT 'none',
  read_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX notifications_user ON notifications(user_id, created_at DESC);

CREATE TABLE audit (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  ip_hash TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX audit_time ON audit(created_at DESC);
CREATE INDEX audit_actor ON audit(actor_id, created_at DESC);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
