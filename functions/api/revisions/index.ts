import { json, type Env } from '../../lib/env'
import { TREE_ID } from '../../lib/revisions'

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { results } = await env.DB.prepare(
    `SELECT id, editor, note, created_at AS createdAt
     FROM revisions WHERE tree_id = ? ORDER BY id DESC LIMIT 200`,
  )
    .bind(TREE_ID)
    .all()
  return json({ revisions: results })
}
