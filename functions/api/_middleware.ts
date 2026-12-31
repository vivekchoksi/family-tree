import { getSession } from '../lib/auth'
import { error, type Env } from '../lib/env'

export const onRequest: PagesFunction<Env> = async ({ request, env, next }) => {
  if (!env.FAMILY_PASSWORD) return error(500, 'FAMILY_PASSWORD is not set on the server.')

  if (request.method !== 'GET') {
    // Blocks other sites from submitting changes with a visitor's cookie.
    const origin = request.headers.get('Origin')
    const isJson = request.headers.get('Content-Type')?.startsWith('application/json')
    if (!isJson || (origin && new URL(origin).host !== new URL(request.url).host)) {
      return error(403, 'Request refused.')
    }
  }

  if (new URL(request.url).pathname !== '/api/login' && !(await getSession(env, request))) {
    return error(401, 'Please enter the family password.')
  }
  return next()
}
