import type { Tree } from './types'

export const hasPerson = (tree: Tree, id: string) => Object.hasOwn(tree.people, id)

export const childrenOf = (tree: Tree, id: string): string[] =>
  Object.values(tree.people)
    .filter((p) => p.parentIds.includes(id))
    .sort((a, b) => (a.birthYear ?? Infinity) - (b.birthYear ?? Infinity))
    .map((p) => p.id)

/** Recorded partners, plus anyone who shares a child with this person. */
export function partnersOf(tree: Tree, id: string): string[] {
  const found = new Set<string>()
  for (const [a, b] of tree.couples) {
    if (a === id) found.add(b)
    if (b === id) found.add(a)
  }
  for (const person of Object.values(tree.people)) {
    if (person.parentIds.includes(id)) {
      for (const other of person.parentIds) if (other !== id) found.add(other)
    }
  }
  return [...found]
}

/** Full and half siblings. */
export function siblingsOf(tree: Tree, id: string): string[] {
  const parents = tree.people[id]?.parentIds ?? []
  return Object.values(tree.people)
    .filter((p) => p.id !== id && p.parentIds.some((x) => parents.includes(x)))
    .map((p) => p.id)
}

/** Everyone reachable by repeatedly following `next`, not including the start. */
export function walk(start: string, next: (id: string) => string[]): Set<string> {
  const seen = new Set<string>()
  const queue = [...next(start)]
  while (queue.length) {
    const id = queue.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    queue.push(...next(id))
  }
  return seen
}

export const ancestorsOf = (tree: Tree, id: string) =>
  walk(id, (x) => tree.people[x]?.parentIds ?? [])

export const descendantsOf = (tree: Tree, id: string) => walk(id, (x) => childrenOf(tree, x))

/**
 * True for someone who joined the family through a partner: they have no recorded
 * parents, but a partner does. The tree follows the families of `centerId` and their
 * partners, so those people and their ancestors never count.
 */
export function marriedIn(tree: Tree, id: string, centerId: string): boolean {
  const followed = [centerId, ...partnersOf(tree, centerId)]
  return (
    !tree.people[id]?.parentIds.length &&
    partnersOf(tree, id).some((x) => tree.people[x]!.parentIds.length > 0) &&
    !followed.some((x) => x === id || ancestorsOf(tree, x).has(id))
  )
}
