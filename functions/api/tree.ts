import { error, json, readBody, type Env } from '../lib/env'
import { latestTree, saveRevision } from '../lib/revisions'

export const onRequestGet: PagesFunction<Env> = async ({ env }) => json(await latestTree(env))

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readBody(request)
  if (!body) return error(400, 'Invalid request.')
  const { tree, baseRevision, editor, email, note } = body
  return saveRevision(env, { tree, baseRevision, editor, email, note })
}
