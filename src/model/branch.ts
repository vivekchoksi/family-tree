import { ancestorsOf, descendantsOf, hasPerson, partnersOf, siblingsOf } from './relations'
import type { Tree } from './types'

/**
 * One person's branch: their ancestors, descendants and siblings, plus the
 * partners of the person and of every descendant. Returns a smaller tree.
 */
export function branchOf(tree: Tree, focusId: string): Tree {
  if (!hasPerson(tree, focusId)) return tree
  const line = [focusId, ...descendantsOf(tree, focusId)]
  const keep = new Set([
    ...line,
    ...line.flatMap((id) => partnersOf(tree, id)),
    ...ancestorsOf(tree, focusId),
    ...siblingsOf(tree, focusId),
  ])
  return {
    schemaVersion: tree.schemaVersion,
    people: Object.fromEntries(
      Object.values(tree.people)
        .filter((p) => keep.has(p.id))
        .map((p) => [p.id, { ...p, parentIds: p.parentIds.filter((x) => keep.has(x)) }]),
    ),
    couples: tree.couples.filter(([a, b]) => keep.has(a) && keep.has(b)),
  }
}
