import { parseEditor } from '../../src/model/editor'
import { parseTree } from '../../src/model/validate'
import { emptyTree, LIMITS, type Tree } from '../../src/model/types'
import { error, json, type Env } from './env'

export const TREE_ID = 'main'
const KEEP_REVISIONS = 1000
const KEEP_CHARS = 300_000_000

export async function latestTree(env: Env): Promise<{ revision: number; tree: Tree }> {
  const row = await env.DB.prepare(
    'SELECT id, data FROM revisions WHERE tree_id = ? ORDER BY id DESC LIMIT 1',
  )
    .bind(TREE_ID)
    .first<{ id: number; data: string }>()
  return row ? { revision: row.id, tree: JSON.parse(row.data) } : { revision: 0, tree: emptyTree() }
}

/** Validates, then appends a revision only if `baseRevision` is still the newest. */
export async function saveRevision(
  env: Env,
  input: { tree: unknown; baseRevision: unknown; editor: unknown; email: unknown; note: unknown },
): Promise<Response> {
  if (!Number.isInteger(input.baseRevision)) return error(400, 'Missing base revision.')
  const editor = parseEditor(input.editor, input.email)
  if (!editor) return error(400, 'Add your name and email to edit. Refresh the page if you are not asked.')
  let tree: Tree
  try {
    tree = parseTree(input.tree)
  } catch (e) {
    return error(400, (e as Error).message)
  }
  const data = JSON.stringify(tree)
  if (new TextEncoder().encode(data).length > LIMITS.documentBytes) {
    return error(413, 'The tree is too large to save. Shorten some bios.')
  }
  const label = (value: unknown, fallback: string) =>
    (typeof value === 'string' && value.trim().slice(0, 80)) || fallback

  const result = await env.DB.prepare(
    `INSERT INTO revisions (tree_id, data, editor, note, created_at, editor_email)
     SELECT ?1, ?2, ?3, ?4, ?5, ?7
     WHERE COALESCE((SELECT MAX(id) FROM revisions WHERE tree_id = ?1), 0) = ?6`,
  )
    .bind(
      TREE_ID,
      data,
      editor.name,
      label(input.note, 'Edit'),
      new Date().toISOString(),
      input.baseRevision,
      editor.email,
    )
    .run()
  if (result.meta.changes === 0) {
    return error(409, 'Someone else saved first, so your change was not saved. The tree is now up to date: please try again.')
  }

  // Drop the oldest versions once there are too many, or they take too much space.
  await env.DB.prepare(
    `DELETE FROM revisions WHERE tree_id = ?1 AND id IN (
       SELECT id FROM (
         SELECT id,
                ROW_NUMBER() OVER (ORDER BY id DESC) AS position,
                SUM(LENGTH(data)) OVER (ORDER BY id DESC) AS total
         FROM revisions WHERE tree_id = ?1
       ) WHERE position > ?2 OR total > ?3
     )`,
  )
    .bind(TREE_ID, KEEP_REVISIONS, KEEP_CHARS)
    .run()

  return json({ revision: result.meta.last_row_id, tree })
}
