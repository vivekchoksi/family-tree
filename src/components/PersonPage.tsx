import { useEffect, useMemo, useRef, useState } from 'react'
import { firstName } from '../format'
import { branchOf } from '../model/branch'
import { removePerson, unlink, updatePerson, type RelationKind } from '../model/mutations'
import { childrenOf, partnersOf } from '../model/relations'
import type { Tree } from '../model/types'
import { AddFamily } from './AddFamily'
import { PersonForm } from './PersonForm'
import { TreeChart } from './TreeChart'

interface Props {
  tree: Tree
  id: string
  /** The person the tree is built around. */
  centerId: string
  /** Moves the keyboard and screen reader to this person when they appear. */
  takeFocus: boolean
  /** Makes a change, reporting rule violations instead of saving. */
  onChange: (change: () => Tree, note: string) => Promise<boolean>
  /** Runs the action once we know who is editing. */
  onEdit: (action: () => void) => void
  onSelect: (id: string) => void
  /** Told whether the details have changes that are not saved yet. */
  onUnsaved: (unsaved: boolean) => void
}

/** The tree around one person, beside a form holding their details. */
export function PersonPage({ tree, id, centerId, takeFocus, onChange, onEdit, onSelect, onUnsaved }: Props) {
  const [adding, setAdding] = useState(false)
  // Closing only hides the panel, so anything typed is still there when it reopens.
  const [open, setOpen] = useState(true)
  // Memoised so the tree only redraws when what it shows changes.
  const family = useMemo(() => branchOf(tree, id), [tree, id])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (takeFocus) heading.current?.focus({ preventScroll: true })
  }, [])

  const person = tree.people[id]!
  const links: [RelationKind, string[]][] = [
    ['parent', person.parentIds],
    ['partner', partnersOf(tree, id)],
    ['child', childrenOf(tree, id)],
  ]
  const save = (make: () => Tree, note: string, done?: () => void) =>
    onEdit(() => void onChange(make, note).then((ok) => ok && done?.()))

  return (
    <div className={`flex flex-1 flex-col md:min-h-0 ${open ? 'md:flex-row' : ''}`}>
      <div className={`relative m-4 shrink-0 md:h-auto md:min-w-0 md:flex-1 md:shrink ${open ? 'h-96' : 'min-h-96 flex-1'}`}>
        <TreeChart tree={family} personId={id} onSelect={(next) => (next === id && !open ? setOpen(true) : onSelect(next))} />
      </div>
      <div
        className={`flex-col border-t border-slate-200 bg-slate-50 md:w-80 md:shrink-0 md:overflow-y-auto md:border-t-0 md:border-l ${open ? 'flex' : 'hidden'}`}
      >
        <div className="p-4">
        <div className="mb-3 flex items-start gap-2">
          <h2 ref={heading} tabIndex={-1} className="min-w-0 flex-1 text-lg font-bold break-words outline-none">
            Edit details for {person.name}
          </h2>
          <button className="btn -mt-2 w-12 shrink-0 !px-0 text-2xl" aria-label="Close" onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        <PersonForm
          initial={person}
          submitLabel="Save"
          onUnsaved={onUnsaved}
          onSubmit={async (details) => save(() => updatePerson(tree, id, details), `Edited ${details.name}`)}
        />
        <div className="mt-4 border-t border-slate-300 pt-4">
          {adding ? (
            <AddFamily
              tree={tree}
              id={id}
              centerId={centerId}
              onSave={(make, note) => save(make, note, () => setAdding(false))}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <button className="btn w-full" onClick={() => setAdding(true)}>
              Add family
            </button>
          )}
        </div>
        <details className="mt-4 border-t border-slate-300 pt-2">
          <summary className="min-h-12 cursor-pointer py-2">Fix a wrong family link, or delete</summary>
          <ul className="flex flex-col gap-2">
            {links.flatMap(([kind, ids]) =>
              ids.map((other) => {
                const name = tree.people[other]!.name
                return (
                  <li key={kind + other}>
                    <button
                      className="btn w-full text-left"
                      onClick={() => {
                        if (confirm(`Remove the link between ${person.name} and ${name}? Both people stay in the tree.`)) {
                          save(() => unlink(tree, id, kind, other), `Unlinked ${person.name} and ${name}`)
                        }
                      }}
                    >
                      {name} is not {firstName(person.name)}’s {kind}
                    </button>
                  </li>
                )
              }),
            )}
            <li>
              <button
                className="btn w-full text-left !text-red-800"
                onClick={() => {
                  if (confirm(`Delete ${person.name} from the tree? You can undo this.`)) {
                    save(() => removePerson(tree, id), `Deleted ${person.name}`)
                  }
                }}
              >
                Delete {person.name}
              </button>
            </li>
          </ul>
        </details>
        </div>
      </div>
    </div>
  )
}
