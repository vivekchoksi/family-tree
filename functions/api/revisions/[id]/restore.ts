import { error, readBody, type Env } from '../../../lib/env'
import { saveRevision, TREE_ID } from '../../../lib/revisions'

export const onRequestPost: PagesFunction<Env, 'id'> = async ({ request, env, params }) => {
  const id = Number(params.id)
  const body = await readBody(request, 2000)
  if (!Number.isInteger(id) || !body) return error(400, 'Invalid request.')

  const row = await env.DB.prepare('SELECT data FROM revisions WHERE tree_id = ? AND id = ?')
    .bind(TREE_ID, id)
    .first<{ data: string }>()
  if (!row) return error(404, 'That version no longer exists.')

  return saveRevision(env, {
    tree: JSON.parse(row.data),
    baseRevision: body.baseRevision,
    editor: body.editor,
    email: body.email,
    note: 'Restored an earlier version',
  })
}
