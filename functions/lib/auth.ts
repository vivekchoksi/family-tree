// The only place that knows how people sign in. Replace this file to add accounts.
import type { Env } from './env'

const COOKIE = 'ft_session'
const MAX_AGE = 60 * 60 * 24 * 90
const encoder = new TextEncoder()

export async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Constant-time for equal-length strings. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function passwordMatches(env: Env, attempt: string): Promise<boolean> {
  // Comparing HMACs hides the real password's length.
  const [a, b] = await Promise.all([hmac('compare', attempt), hmac('compare', env.FAMILY_PASSWORD)])
  return safeEqual(a, b)
}

export async function sessionCookie(env: Env, request: Request): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE
  const value = `${expires}.${await hmac(env.FAMILY_PASSWORD, `session:${expires}`)}`
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE}${secure}`
}

export async function getSession(env: Env, request: Request): Promise<boolean> {
  const match = request.headers.get('Cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([0-9a-f]+)`))
  if (!match) return false
  const [, expires, signature] = match as unknown as [string, string, string]
  if (Number(expires) < Date.now() / 1000) return false
  return safeEqual(signature, await hmac(env.FAMILY_PASSWORD, `session:${expires}`))
}
