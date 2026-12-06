import { z } from 'zod';

export const LIMITS = {
  instantSend: 1_000_00,
  managerSend: 10_000_00,
  instantDeposit: 2_000_00,
  dailySend: 25_000_00,
  maxAmount: 50_000_00,
  disputeDays: 60,
  idleMs: 15 * 60_000,
  sessionMs: 12 * 3600_000,
  codeMs: 10 * 60_000,
  lockMs: 15 * 60_000,
  maxFailedLogins: 5,
} as const;

export const ROUTING_NUMBER = '021000987';
export const ACCOUNT_KINDS = { checking: 'Checking', savings: 'Savings', business: 'Business' } as const;
export const US_STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'] as const;

const COMMON = ['password', 'password1', 'password123', '1234567890', 'qwertyuiop', 'iloveyou12', 'letmein123', 'welcome123', 'cyberbank1', 'abcdefghij'];

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, min > 1 ? `${label} needs at least ${min} characters` : `Enter ${label.toLowerCase()}`).max(max, `${label} is too long`);

export const email = z.string().trim().toLowerCase().email('Enter a valid email');
export const password = z.string().min(10, 'Use at least 10 characters').max(200)
  .refine((p) => !COMMON.includes(p.toLowerCase()), 'This password is too common');
const phone = z.string().trim().transform((s) => s.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')).refine((s) => s.length === 10, 'Enter a 10 digit US phone number');
const zip = z.string().trim().regex(/^\d{5}$/, 'Enter a 5 digit ZIP code');
// Accepts "1,234.56" or "$20"; returns whole cents.
export const amount = z.union([z.string(), z.number()]).transform((v, ctx) => {
  const s = String(v).replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) { ctx.addIssue({ code: 'custom', message: 'Enter an amount like 25 or 25.50' }); return z.NEVER; }
  const cents = Math.round(Number(s) * 100);
  if (cents < 1) { ctx.addIssue({ code: 'custom', message: 'Amount must be more than zero' }); return z.NEVER; }
  if (cents > LIMITS.maxAmount) { ctx.addIssue({ code: 'custom', message: 'The most you can move at once is $50,000' }); return z.NEVER; }
  return cents;
});
const memo = z.string().trim().max(120, 'Keep the note under 120 characters').optional().transform((s) => s || null);

export const signupSchema = z.object({
  role: z.enum(['customer', 'merchant']),
  first_name: text(1, 40, 'First name'),
  last_name: text(1, 40, 'Last name'),
  business_name: z.string().trim().max(80).optional(),
  email,
  password,
  phone,
  address: text(3, 120, 'Street address'),
  city: text(2, 60, 'City'),
  state: z.enum(US_STATES, { message: 'Pick a state' }),
  zip,
}).refine((d) => d.role !== 'merchant' || (d.business_name ?? '').length >= 2, { path: ['business_name'], message: 'Enter your business name' });

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
export const codeSchema = z.object({ challenge: z.string().min(10), code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code') });
export const stepUp = z.object({ challenge: z.string().min(10), code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code') });

export const profileSchema = z.object({
  first_name: text(1, 40, 'First name'), last_name: text(1, 40, 'Last name'), business_name: z.string().trim().max(80).optional(),
  phone, address: text(3, 120, 'Street address'), city: text(2, 60, 'City'), state: z.enum(US_STATES, { message: 'Pick a state' }), zip,
});
export const passwordChangeSchema = z.object({ current: z.string().min(1, 'Enter your current password'), next: password }).merge(stepUp);
export const emailChangeSchema = z.object({ next: email }).merge(stepUp);
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20), password });

export const openAccountSchema = z.object({ kind: z.enum(['checking', 'savings', 'business']), nickname: z.string().trim().max(30).optional() });
export const internalSchema = z.object({ from: z.string(), to: z.string(), amount, memo });
export const sendSchema = z.object({ from: z.string(), to: z.string().trim().min(3, 'Enter an email or account number'), amount, memo, save_payee: z.boolean().optional() })
  .merge(stepUp.partial());
export const depositSchema = z.object({ to: z.string(), amount, memo });
export const withdrawSchema = z.object({ from: z.string(), amount, memo });
export const requestSchema = z.object({ account: z.string(), customer: email, amount, note: memo });
export const payRequestSchema = z.object({ from: z.string() }).merge(stepUp);
export const reasonSchema = z.object({ reason: z.string().trim().min(5, 'Give a short reason (5 characters or more)').max(300) });
export const decideSchema = z.object({ reason: z.string().trim().max(300).optional() });
export const disputeSchema = z.object({ reason: z.string().trim().min(10, 'Tell us what went wrong (10 characters or more)').max(500) });
export const resolveSchema = z.object({ outcome: z.enum(['refunded', 'denied']), note: z.string().trim().min(5, 'Add a short note for the customer').max(300) });

export type Role = 'customer' | 'merchant' | 'employee' | 'manager';
export type Me = {
  id: string; email: string; role: Role; first_name: string; last_name: string; business_name: string | null;
  phone: string | null; address: string | null; city: string | null; state: string | null; zip: string | null;
  status: 'active' | 'frozen'; is_demo: number;
};
export type Account = { id: string; number: string; kind: 'checking' | 'savings' | 'business'; nickname: string | null; balance_cents: number; held_cents: number; status: string; created_at: number };
export type Activity = {
  id: string; transfer_id: string; kind: string; status: string; amount_cents: number; signed_cents: number; memo: string | null;
  counterparty: string | null; account_id: string; balance_after: number | null; created_at: number;
};

export const isStaff = (r: string) => r === 'employee' || r === 'manager';
export const needsFor = (cents: number) => (cents > LIMITS.managerSend ? 'manager' : cents > LIMITS.instantSend ? 'employee' : null);
