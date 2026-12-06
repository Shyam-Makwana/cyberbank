import type { Env } from '../env';

export type Mail = { to: string; subject: string; html: string };

// Reserved test domains never receive mail, and bounces hurt sender reputation.
const UNDELIVERABLE = /@(example\.(com|org|net)|[^@]+\.(test|demo|invalid))$/i;

export async function sendMail(env: Env, m: Mail) {
  if (!env.BREVO_API_KEY || UNDELIVERABLE.test(m.to)) return false;
  const [, name, address] = env.MAIL_FROM.match(/^(.*?)\s*<(.+)>$/) ?? [, 'CyberBank', env.MAIL_FROM];
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name, email: address }, replyTo: { email: env.MAIL_REPLY_TO }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html }),
  });
  return res.ok;
}

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function layout(title: string, body: string, cta?: { label: string; url: string }) {
  return `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#101814">
<p style="font-weight:700;color:#1D5A43;margin:0 0 16px">CyberBank</p>
<h1 style="font-size:20px;margin:0 0 12px">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.6">${body}</div>
${cta ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#1D5A43;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600">${esc(cta.label)}</a></p>` : ''}
<p style="font-size:12px;color:#5F6B66;margin-top:32px">CyberBank is a demo bank. No real money is ever moved. We will never ask for your password or code by email or phone.</p></div>`;
}

export const codeMail = (code: string, why: string) =>
  layout('Your CyberBank code', `<p>Use this code to ${esc(why)}:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It works for 10 minutes. If you did not ask for it, change your password.</p>`);
