import { useEffect, useRef, useState } from 'react'
import { firstName, lifespan, normalise } from '../format'
import { addPerson, addSibling, link } from '../model/mutations'
import { marriedIn, partnersOf } from '../model/relations'
import { LIMITS, type Tree } from '../model/types'
import { REPO, SCOPE } from '../site'

interface Props {
  tree: Tree
  id: string
  centerId: string
  onSave: (change: () => Tree, note: string) => void
  onCancel: () => void
}

type Relation = 'parent' | 'sibling' | 'partner' | 'child'

/** One form: who they are to this person, their name, and anything else known. */
export function AddFamily({ tree, id, centerId, onSave, onCancel }: Props) {
  const person = tree.people[id]!
  const partners = partnersOf(tree, id)
  const [relation, setRelation] = useState<Relation | ''>('')
  const [name, setName] = useState('')
  const [existing, setExisting] = useState<string | null>(null)
  const [birthYear, setBirthYear] = useState('')
  const [place, setPlace] = useState('')
  const [otherParent, setOtherParent] = useState(partners.length === 1 ? partners[0]! : '')
  const first = useRef<HTMLSelectElement>(null)
  useEffect(() => first.current?.focus(), [])

  const canAddParent = person.parentIds.length < 2 && !marriedIn(tree, id, centerId)
  const relations: Relation[] = [...(canAddParent ? (['parent'] as const) : []), 'sibling', 'partner', 'child']

  const words = normalise(name).split(/\s+/).filter(Boolean)
  const matches =
    words.length && !existing
      ? Object.values(tree.people)
          .filter((p) => p.id !== id && words.every((w) => normalise(p.name).includes(w)))
          .slice(0, 3)
      : []

  const save = () => {
    if (!relation) return
    const full = name.trim()
    onSave(
      () => {
        const other = existing ?? crypto.randomUUID()
        const details = {
          name: full,
          gender: 'unspecified' as const,
          birthYear: birthYear ? Number(birthYear) : undefined,
          place: place.trim() || undefined,
        }
        const base = existing ? tree : addPerson(tree, details, other)
        if (relation === 'sibling') return addSibling(base, id, other)
        const second = relation === 'child' && otherParent !== other ? otherParent : ''
        return link(base, id, relation, other, second || undefined)
      },
      existing ? `Linked ${person.name} and ${full}` : `Added ${full}`,
    )
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <h3 className="text-lg font-bold break-words">Add family for {person.name}</h3>
      <label>
        Relationship
        <select
          ref={first}
          className="field mt-1"
          required
          value={relation}
          onChange={(e) => setRelation(e.target.value as Relation)}
        >
          <option value="">Choose…</option>
          {relations.map((r) => (
            <option key={r} value={r}>
              {firstName(person.name)}’s {r}
            </option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input
          className="field mt-1"
          required
          pattern=".*\S.*"
          autoComplete="off"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setExisting(null)
          }}
        />
      </label>
      {matches.length > 0 && (
        <div>
          <p>Already in the tree? Tap to use them:</p>
          <ul className="mt-1 flex flex-col gap-1">
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="btn w-full text-left"
                  onClick={() => {
                    setName(p.name)
                    setExisting(p.id)
                  }}
                >
                  {[p.name, lifespan(p), p.place].filter(Boolean).join(', ')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {existing && <p role="status">Already in the tree. They will be linked, not added again.</p>}
      {relation === 'child' && partners.length > 0 && (
        <label>
          Other parent
          <select className="field mt-1" value={otherParent} onChange={(e) => setOtherParent(e.target.value)}>
            {partners.map((x) => (
              <option key={x} value={x}>
                {tree.people[x]!.name}
              </option>
            ))}
            <option value="">Someone else, or not sure</option>
          </select>
        </label>
      )}
      {!existing && (
        <>
          <label>
            Birth year
            <input
              className="field mt-1"
              type="number"
              min={LIMITS.minYear}
              max={LIMITS.maxYear}
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
            />
          </label>
          <label>
            Lives or lived in
            <input className="field mt-1" maxLength={LIMITS.place} value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary">Add</button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <p className="text-sm">
        {SCOPE} If you want one for your family,{' '}
        <a className="text-blue-800 underline" href={REPO} target="_blank" rel="noreferrer">
          clone this project on GitHub
        </a>
        .
      </p>
    </form>
  )
}
