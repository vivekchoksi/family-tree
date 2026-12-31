import { useState } from 'react'
import { lifespan } from '../format'
import type { Tree } from '../model/types'

const normalise = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function SearchBar({ tree, onPick }: { tree: Tree; onPick: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const words = normalise(query).split(/\s+/).filter(Boolean)
  const matches = words.length
    ? Object.values(tree.people)
        .filter((p) => {
          const haystack = normalise(`${p.name} ${p.place ?? ''}`)
          return words.every((w) => haystack.includes(w))
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 10)
    : []

  const pick = (id: string) => {
    onPick(id)
    setQuery('')
  }

  return (
    <div className="relative w-full max-w-sm">
      <input
        className="field"
        type="search"
        aria-label="Search people"
        placeholder="Search by name or place"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setQuery('')
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(i + 1, matches.length - 1))
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(i - 1, 0))
          }
          if (e.key === 'Enter' && matches[active]) pick(matches[active].id)
        }}
      />
      {words.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full rounded-md border border-stone-300 bg-white shadow-lg">
          {matches.map((p, i) => (
            <li key={p.id}>
              <button
                className={`w-full cursor-pointer px-3 py-1.5 text-left text-sm ${i === active ? 'bg-emerald-100' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(p.id)}
              >
                {p.name}
                <span className="ml-2 text-stone-500">
                  {[lifespan(p), p.place].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="px-3 py-1.5 text-sm text-stone-500">No one found</li>}
        </ul>
      )}
    </div>
  )
}
