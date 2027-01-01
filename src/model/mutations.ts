import { descendantsOf, hasPerson } from './relations'
import { LIMITS, type Person, type PersonDetails, type Tree } from './types'

export type RelationKind = 'parent' | 'child' | 'partner'

/** Every function returns a new tree and leaves the input untouched. */

function mustGet(tree: Tree, id: string): Person {
  if (!hasPerson(tree, id)) throw new Error('That person is no longer in the tree.')
  return tree.people[id]!
}

const withPerson = (tree: Tree, person: Person): Tree => ({
  ...tree,
  people: { ...tree.people, [person.id]: person },
})

export function addPerson(tree: Tree, details: PersonDetails, id: string = crypto.randomUUID()): Tree {
  if (Object.keys(tree.people).length >= LIMITS.people) {
    throw new Error(`The tree is limited to ${LIMITS.people} people.`)
  }
  return withPerson(tree, { ...details, id, parentIds: [] })
}

export function updatePerson(tree: Tree, id: string, details: PersonDetails): Tree {
  const { parentIds } = mustGet(tree, id)
  return withPerson(tree, { ...details, id, parentIds })
}

export function addParent(tree: Tree, childId: string, parentId: string): Tree {
  const child = mustGet(tree, childId)
  mustGet(tree, parentId)
  if (child.parentIds.includes(parentId)) return tree
  if (child.parentIds.length >= 2) throw new Error(`${child.name} already has two parents.`)
  if (childId === parentId || descendantsOf(tree, childId).has(parentId)) {
    throw new Error('That would make someone their own ancestor.')
  }
  return withPerson(tree, { ...child, parentIds: [...child.parentIds, parentId] })
}

export function addPartner(tree: Tree, a: string, b: string): Tree {
  mustGet(tree, a)
  mustGet(tree, b)
  if (a === b) throw new Error('A person cannot be their own partner.')
  if (tree.couples.some((c) => c.includes(a) && c.includes(b))) return tree
  return { ...tree, couples: [...tree.couples, [a, b]] }
}

/**
 * Link `otherId` to `anchorId` as their parent, child or partner.
 * For a child, `secondParentId` records the other parent.
 */
export function link(
  tree: Tree,
  anchorId: string,
  kind: RelationKind,
  otherId: string,
  secondParentId?: string,
): Tree {
  if (kind === 'parent') return addParent(tree, anchorId, otherId)
  if (kind === 'partner') return addPartner(tree, anchorId, otherId)
  const next = addParent(tree, otherId, anchorId)
  return secondParentId ? addParent(next, otherId, secondParentId) : next
}

/**
 * Make `otherId` a sibling of `id`. Siblings are people who share a parent, so when
 * neither has one recorded, an "Unknown parent" joins them until someone fills it in.
 */
export function addSibling(tree: Tree, id: string, otherId: string): Tree {
  const person = mustGet(tree, id)
  const other = mustGet(tree, otherId)
  if (id === otherId) throw new Error('A person cannot be their own sibling.')
  if (person.parentIds.length) return person.parentIds.reduce((t, x) => addParent(t, otherId, x), tree)
  if (other.parentIds.length) return other.parentIds.reduce((t, x) => addParent(t, id, x), tree)
  const unknown = crypto.randomUUID()
  const next = addPerson(tree, { name: 'Unknown parent', gender: 'unspecified' }, unknown)
  return addParent(addParent(next, id, unknown), otherId, unknown)
}

export function unlink(tree: Tree, anchorId: string, kind: RelationKind, otherId: string): Tree {
  if (kind === 'partner') {
    const shared = Object.values(tree.people).some(
      (p) => p.parentIds.includes(anchorId) && p.parentIds.includes(otherId),
    )
    if (shared) throw new Error('They share a child. Remove a parent link from the child first.')
    return {
      ...tree,
      couples: tree.couples.filter((c) => !(c.includes(anchorId) && c.includes(otherId))),
    }
  }
  const [childId, parentId] = kind === 'parent' ? [anchorId, otherId] : [otherId, anchorId]
  const child = mustGet(tree, childId)
  return withPerson(tree, { ...child, parentIds: child.parentIds.filter((x) => x !== parentId) })
}

export function removePerson(tree: Tree, id: string): Tree {
  mustGet(tree, id)
  return {
    ...tree,
    people: Object.fromEntries(
      Object.values(tree.people)
        .filter((p) => p.id !== id)
        .map((p) => [p.id, { ...p, parentIds: p.parentIds.filter((x) => x !== id) }]),
    ),
    couples: tree.couples.filter((c) => !c.includes(id)),
  }
}

