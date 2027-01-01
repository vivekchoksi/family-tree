import { normalise } from '../format'
import { overviewRoot } from './overview'
import type { Tree } from './types'

/**
 * Who the site opens on: the named person, allowing for a middle name. If they are
 * not in the tree, the head of the largest line, then anyone at all.
 */
export function startPerson(tree: Tree, name: string): string | undefined {
  const people = Object.values(tree.people)
  const wanted = normalise(name).split(/\s+/)
  const words = (x: string) => normalise(x).trim().split(/\s+/)
  const exact = people.find((p) => words(p.name).join(' ') === wanted.join(' '))
  const close = people.find((p) => {
    const w = words(p.name)
    return w[0] === wanted[0] && w.at(-1) === wanted.at(-1)
  })
  return (exact ?? close)?.id ?? overviewRoot(tree) ?? people[0]?.id
}
