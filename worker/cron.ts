import type { Env } from './env';
import { ensureDemo, seedDemo } from './seed';

const H = 3600_000;

export async function runCron(env: Env, cron: string) {
  if (cron === '0 10 * * *') return seedDemo(env);
  const t = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE expires_at < ?').bind(t - H),
    env.DB.prepare('DELETE FROM password_resets WHERE expires_at < ?').bind(t - H),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ? OR ended_at < ?').bind(t - 30 * 24 * H, t - 30 * 24 * H),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(t - 24 * H),
  ]);
  await ensureDemo(env);
}
