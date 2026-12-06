import { Hono } from 'hono';
import type { App, Env } from './env';
import { loadUser } from './lib/auth';
import { ApiError } from './lib/http';
import { auth } from './routes/auth';
import { me } from './routes/me';
import { accounts } from './routes/accounts';
import { move } from './routes/move';
import { requests } from './routes/requests';
import { staff } from './routes/staff';
import { runCron } from './cron';

const app = new Hono<App>().basePath('/api');

app.use('*', async (c, next) => {
  // Writes must come from our own pages via fetch.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin');
    if (c.req.header('x-requested-with') !== 'fetch' || (origin && origin !== new URL(c.req.url).origin)) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Request blocked.' } }, 403);
    }
  }
  c.set('user', await loadUser(c));
  await next();
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'same-origin');
});

app.route('/auth', auth);
app.route('/me', me);
app.route('/move', move);
app.route('/requests', requests);
app.route('/staff', staff);
app.route('/', accounts);

app.notFound((c) => c.json({ error: { code: 'NOT_FOUND', message: 'Not found.' } }, 404));
app.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: { code: err.code, message: err.message, fields: err.fields } }, err.status as 400);
  console.error(err);
  return c.json({ error: { code: 'SERVER', message: 'Something went wrong on our side. Please try again.' } }, 500);
});

export default {
  fetch: app.fetch,
  scheduled: (event: ScheduledController, env: Env, ctx: ExecutionContext) => ctx.waitUntil(runCron(env, event.cron)),
} satisfies ExportedHandler<Env>;
