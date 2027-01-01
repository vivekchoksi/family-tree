import { describe, expect, it } from 'vitest'
import { addPerson, link } from './mutations'
import { startPerson } from './start'
import { emptyTree, type Tree } from './types'

/** Entirely fictional family. */
function sample(): Tree {
  let t = emptyTree()
  for (const id of ['gran', 'amy', 'bob', 'kid', 'wife', 'stranger']) {
    t = addPerson(t, { name: `${id} Test`, gender: 'unspecified' }, id)
  }
  t = link(t, 'gran', 'child', 'amy')
  t = link(t, 'gran', 'child', 'bob')
  t = link(t, 'bob', 'partner', 'wife')
  return link(t, 'bob', 'child', 'kid', 'wife')
}

describe('starting person', () => {
  it('finds them by name, ignoring case, accents and middle names', () => {
    expect(startPerson(sample(), 'Kid Tést')).toBe('kid')
    const t = addPerson(sample(), { name: 'Zed Middle Test', gender: 'unspecified' }, 'zed')
    expect(startPerson(t, 'Zed Test')).toBe('zed')
  })
  it('falls back to the largest line, and copes with an empty tree', () => {
    expect(startPerson(sample(), 'Nobody Here')).toBe('gran')
    expect(startPerson(emptyTree(), 'Nobody Here')).toBeUndefined()
  })
})
