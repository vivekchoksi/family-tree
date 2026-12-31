import { hmac, passwordMatches, sessionCookie } from '../lib/auth'
import { error, json, readBody, type Env } from '../lib/env'

const WINDOW_SECONDS = 15 * 60
const MAX_ATTEMPTS = 10

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readBody(request, 2000)
  if (typeof body?.password !== 'string') return error(400, 'Enter the password.')

  const now = Math.floor(Date.now() / 1000)
  const ip = await hmac(env.FAMILY_PASSWORD, request.headers.get('CF-Connecting-IP') ?? 'local')

  // The attempt is recorded before checking, so parallel guesses are counted too.
  const [, , count] = await env.DB.batch<{ n: number }>([
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - WINDOW_SECONDS),
    env.DB.prepare('INSERT INTO login_attempts (ip_hash, at) VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ?').bind(ip),
  ])
  if ((count?.results[0]?.n ?? 0) > MAX_ATTEMPTS) {
    return error(429, 'Too many attempts. Try again in 15 minutes.')
  }

  if (!(await passwordMatches(env, body.password))) return error(401, 'That password is not right.')

  await env.DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ip).run()
  return json({ ok: true }, 200, { 'Set-Cookie': await sessionCookie(env, request) })
}
