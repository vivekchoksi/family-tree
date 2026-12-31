import { branchOf } from './branch'
import type { Tree } from './types'

/**
 * Who to draw the opening view around: the ancestor without recorded parents
 * whose line (descendants and their partners) takes in the most people.
 */
export function overviewRoot(tree: Tree): string | undefined {
  let best: string | undefined
  let size = 0
  for (const person of Object.values(tree.people)) {
    if (person.parentIds.length) continue
    const count = Object.keys(branchOf(tree, person.id).people).length
    if (count > size) [best, size] = [person.id, count]
  }
  return best
}
