import { useState } from 'react'
import { lifespan } from '../format'
import { addPerson, link, removePerson, unlink, updatePerson, type RelationKind } from '../model/mutations'
import { childrenOf, partnersOf } from '../model/relations'
import type { Tree } from '../model/types'
import { PersonForm } from './PersonForm'

interface Props {
  tree: Tree
  id: string
  canEdit: boolean
  onSave: (next: Tree, note: string) => Promise<boolean>
  onSelect: (id: string) => void
  onClose: () => void
  onError: (message: string) => void
}

type Mode = { name: 'view' } | { name: 'edit' } | { name: 'add'; kind: RelationKind }

export function PersonPanel({ tree, id, canEdit, onSave, onSelect, onClose, onError }: Props) {
  const [mode, setMode] = useState<Mode>({ name: 'view' })
  const [existingId, setExistingId] = useState('')
  const [secondParentId, setSecondParentId] = useState('')
  const person = tree.people[id]!
  const partners = partnersOf(tree, id)
  const nameOf = (x: string) => tree.people[x]!.name

  /** Runs a model change, reporting rule violations instead of saving. */
  const attempt = async (change: () => Tree, note: string) => {
    let next: Tree
    try {
      next = change()
    } catch (e) {
      onError((e as Error).message)
      return false
    }
    return onSave(next, note)
  }

  const startAdding = (kind: RelationKind) => {
    setExistingId('')
    setSecondParentId(partners.length === 1 ? partners[0]! : '')
    setMode({ name: 'add', kind })
  }

  const relatives = (label: string, kind: RelationKind, ids: string[]) =>
    ids.length > 0 && (
      <div>
        <h3 className="text-xs font-semibold text-stone-500">{label}</h3>
        <ul>
          {ids.map((x) => (
            <li key={x} className="flex items-center justify-between gap-2 text-sm">
              <button className="cursor-pointer text-left underline" onClick={() => onSelect(x)}>
                {nameOf(x)}
              </button>
              {canEdit && <button
                className="cursor-pointer text-xs text-stone-500 hover:text-red-700"
                onClick={() => {
                  if (confirm(`Remove the link between ${person.name} and ${nameOf(x)}? Both people stay in the tree.`)) {
                    void attempt(() => unlink(tree, id, kind, x), `Unlinked ${person.name} and ${nameOf(x)}`)
                  }
                }}
              >
                unlink
              </button>}
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <aside className="flex flex-col gap-3 overflow-y-auto border-stone-300 bg-white p-4 max-md:max-h-[55%] max-md:border-t md:w-80 md:border-l">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">{person.name}</h2>
        <button className="btn" onClick={onClose}>
          Close
        </button>
      </div>

      {mode.name === 'view' && (
        <>
          {lifespan(person) && <p className="text-sm text-stone-600">{lifespan(person)}</p>}
          {person.place && (
            <p className="text-sm text-stone-600">
              {person.deathYear ? 'Last lived in' : 'Current city'}: {person.place}
            </p>
          )}
          {person.bio && <p className="text-sm whitespace-pre-wrap">{person.bio}</p>}
          {canEdit && (
            <button className="btn self-start" onClick={() => setMode({ name: 'edit' })}>
              Edit
            </button>
          )}
          {relatives('Parents', 'parent', person.parentIds)}
          {relatives('Partners', 'partner', partners)}
          {relatives('Children', 'child', childrenOf(tree, id))}
          {canEdit && <div className="flex flex-wrap gap-2">
            {person.parentIds.length < 2 && (
              <button className="btn" onClick={() => startAdding('parent')}>
                + Parent
              </button>
            )}
            <button className="btn" onClick={() => startAdding('partner')}>
              + Partner
            </button>
            <button className="btn" onClick={() => startAdding('child')}>
              + Child
            </button>
          </div>}
          {canEdit && <button
            className="mt-2 cursor-pointer self-start text-sm text-red-700 underline"
            onClick={async () => {
              if (!confirm(`Delete ${person.name}? You can get them back from History.`)) return
              if (await attempt(() => removePerson(tree, id), `Deleted ${person.name}`)) onClose()
            }}
          >
            Delete person
          </button>}
        </>
      )}

      {mode.name === 'edit' && (
        <PersonForm
          initial={person}
          submitLabel="Save"
          onCancel={() => setMode({ name: 'view' })}
          onSubmit={async (details) => {
            const ok = await attempt(() => updatePerson(tree, id, details), `Edited ${details.name}`)
            if (ok) setMode({ name: 'view' })
            return ok
          }}
        />
      )}

      {mode.name === 'add' && (
        <>
          <h3 className="font-semibold">Add a {mode.kind}</h3>
          {mode.kind === 'child' && partners.length > 0 && (
            <label className="text-sm">
              Other parent
              <select className="field mt-1" value={secondParentId} onChange={(e) => setSecondParentId(e.target.value)}>
                <option value="">Not recorded</option>
                {partners.map((x) => (
                  <option key={x} value={x}>
                    {nameOf(x)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm">
            Someone already in the tree
            <select className="field mt-1" value={existingId} onChange={(e) => setExistingId(e.target.value)}>
              <option value="">No, create a new person</option>
              {Object.values(tree.people)
                .filter((p) => p.id !== id)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {[p.name, lifespan(p)].filter(Boolean).join(', ')}
                  </option>
                ))}
            </select>
          </label>
          {existingId ? (
            <div className="flex gap-2">
              <button
                className="btn-primary"
                onClick={async () => {
                  const ok = await attempt(
                    () => link(tree, id, mode.kind, existingId, secondParentId || undefined),
                    `Linked ${person.name} and ${nameOf(existingId)}`,
                  )
                  if (ok) setMode({ name: 'view' })
                }}
              >
                Link
              </button>
              <button className="btn" onClick={() => setMode({ name: 'view' })}>
                Cancel
              </button>
            </div>
          ) : (
            <PersonForm
              submitLabel="Add"
              onCancel={() => setMode({ name: 'view' })}
              onSubmit={async (details) => {
                const newId = crypto.randomUUID()
                const ok = await attempt(
                  () =>
                    link(addPerson(tree, details, newId), id, mode.kind, newId, secondParentId || undefined),
                  `Added ${details.name}`,
                )
                if (ok) setMode({ name: 'view' })
                return ok
              }}
            />
          )}
        </>
      )}
    </aside>
  )
}
