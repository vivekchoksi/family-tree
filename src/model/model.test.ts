import { calculateTree } from 'family-chart'
import { describe, expect, it } from 'vitest'
import { branchOf } from './branch'
import { addPerson, addSibling, link, removePerson, unlink } from './mutations'
import { overviewRoot } from './overview'
import { marriedIn, partnersOf, siblingsOf } from './relations'
import { toChartData } from './toChartData'
import { emptyTree, type Gender, type Tree } from './types'
import { parseTree } from './validate'

/** Entirely fictional family. */
function sample(): Tree {
  let t = emptyTree()
  const add = (id: string, gender: Gender = 'female') => {
    t = addPerson(t, { name: id, gender }, id)
  }
  ;['gran', 'amy', 'bea', 'cal', 'lee', 'kid', 'sib', 'ex', 'half', 'cousin'].forEach((id) => add(id))
  t = link(t, 'amy', 'parent', 'gran')
  t = link(t, 'amy', 'child', 'cal', 'bea') // two mothers
  t = link(t, 'cal', 'partner', 'lee')
  t = link(t, 'cal', 'child', 'kid')
  t = link(t, 'amy', 'child', 'sib', 'bea')
  t = link(t, 'amy', 'child', 'half', 'ex')
  t = link(t, 'gran', 'child', 'cousin')
  return t
}

const ids = (t: Tree) => Object.keys(t.people).sort()

describe('relationships', () => {
  it('treats co-parents as partners', () => {
    expect(partnersOf(sample(), 'amy').sort()).toEqual(['bea', 'ex'])
  })
  it('knows who married in, but never counts the families the tree follows', () => {
    expect(marriedIn(sample(), 'bea', 'cousin')).toBe(true)
    expect(marriedIn(sample(), 'bea', 'cal')).toBe(false) // cal's own parent
    expect(marriedIn(sample(), 'lee', 'sib')).toBe(true)
    expect(marriedIn(sample(), 'lee', 'cal')).toBe(false) // cal's partner
    expect(marriedIn(sample(), 'bea', 'lee')).toBe(false) // parent of lee's partner
    expect(marriedIn(sample(), 'gran', 'sib')).toBe(false)
    expect(marriedIn(sample(), 'cal', 'sib')).toBe(false)
  })
  it('refuses a third parent and ancestor loops', () => {
    expect(() => link(sample(), 'cal', 'parent', 'gran')).toThrow(/two parents/)
    expect(() => link(sample(), 'gran', 'parent', 'kid')).toThrow(/own ancestor/)
  })
  it('adds siblings, with an unknown parent only when neither has one', () => {
    const start = addPerson(sample(), { name: 'new', gender: 'unspecified' }, 'new')
    const known = addSibling(start, 'cal', 'new')
    expect(known.people.new!.parentIds).toEqual(['amy', 'bea'])
    const unknown = addSibling(start, 'gran', 'new')
    expect(siblingsOf(unknown, 'gran')).toEqual(['new'])
    expect(unknown.people[unknown.people.gran!.parentIds[0]!]!.name).toBe('Unknown parent')
    expect(() => parseTree(unknown)).not.toThrow()
  })
  it('removes a person and every link to them', () => {
    const t = removePerson(sample(), 'bea')
    expect(t.people.cal!.parentIds).toEqual(['amy'])
    expect(() => parseTree(t)).not.toThrow()
  })
  it('will not unlink partners who share a child', () => {
    expect(() => unlink(sample(), 'amy', 'partner', 'bea')).toThrow(/share a child/)
  })
})

describe('branch mode', () => {
  it('keeps ancestors, descendants, partners and siblings only', () => {
    expect(ids(branchOf(sample(), 'cal'))).toEqual(
      ['amy', 'bea', 'cal', 'gran', 'half', 'kid', 'lee', 'sib'],
    )
  })
  it('produces a tree that is still valid', () => {
    expect(() => parseTree(branchOf(sample(), 'cal'))).not.toThrow()
  })
})

describe('opening view', () => {
  it('starts from the ancestor with the largest line', () => {
    expect(overviewRoot(sample())).toBe('gran')
  })
  it('handles an empty tree', () => {
    expect(overviewRoot(emptyTree())).toBeUndefined()
  })
})

describe('validation', () => {
  it('rejects links to people who do not exist', () => {
    const t = sample()
    t.couples.push(['cal', 'constructor'])
    expect(() => parseTree(t)).toThrow(/partner link/)
  })
  it('rejects loops and bad years', () => {
    const loop = sample()
    loop.people.gran!.parentIds = ['kid']
    expect(() => parseTree(loop)).toThrow(/ancestor/)
    const years = sample()
    Object.assign(years.people.kid!, { birthYear: 2000, deathYear: 1990 })
    expect(() => parseTree(years)).toThrow(/born/)
  })
  it('drops unknown fields', () => {
    const t = sample()
    Object.assign(t.people.kid!, { extra: 'x' })
    expect(parseTree(t).people.kid).not.toHaveProperty('extra')
  })
})

describe('chart adapter', () => {
  it('lays out every person as the focus without overlapping cards', () => {
    const t = sample()
    for (const main_id of Object.keys(t.people)) {
      const { data } = calculateTree(toChartData(t) as never, {
        main_id,
        single_parent_empty_card: false,
        show_siblings_of_main: true,
      } as never) as unknown as { data: { x: number; y: number }[] }
      const spots = data.map((d) => `${Math.round(d.x)},${Math.round(d.y)}`)
      expect(new Set(spots).size, main_id).toBe(spots.length)
    }
  })
})
