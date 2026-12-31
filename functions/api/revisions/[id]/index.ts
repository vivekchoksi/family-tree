import { error, json, type Env } from '../../../lib/env'
import { TREE_ID } from '../../../lib/revisions'

export const onRequestGet: PagesFunction<Env, 'id'> = async ({ env, params }) => {
  const row = await env.DB.prepare('SELECT data FROM revisions WHERE tree_id = ? AND id = ?')
    .bind(TREE_ID, Number(params.id))
    .first<{ data: string }>()
  return row ? json({ tree: JSON.parse(row.data) }) : error(404, 'That version no longer exists.')
}
