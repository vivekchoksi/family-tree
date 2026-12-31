import { childrenOf, partnersOf } from './relations'
import type { Person, Tree } from './types'

/** The only code that knows the family-chart data format. */
export interface ChartDatum {
  id: string
  data: { gender: 'M' | 'F'; person: Person }
  rels: { parents: string[]; spouses: string[]; children: string[] }
}

/** Returns fresh objects every time, because the library mutates what it is given. */
export function toChartData(tree: Tree): ChartDatum[] {
  return Object.values(tree.people).map((person) => ({
    id: person.id,
    // The library only knows M and F, and uses it for left/right placement.
    // Card colours come from person.gender.
    data: { gender: person.gender === 'female' ? 'F' : 'M', person: { ...person } },
    rels: {
      parents: [...person.parentIds],
      spouses: partnersOf(tree, person.id),
      children: childrenOf(tree, person.id),
    },
  }))
}
