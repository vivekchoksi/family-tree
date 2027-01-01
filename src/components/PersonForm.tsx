import { useEffect, useState } from 'react'
import { LIMITS, type PersonDetails } from '../model/types'

interface Props {
  initial?: PersonDetails
  submitLabel: string
  onSubmit: (details: PersonDetails) => Promise<unknown>
  onCancel?: () => void
  /** Told whether there are changes that are not saved yet. */
  onUnsaved?: (unsaved: boolean) => void
}

export function PersonForm({ initial, submitLabel, onSubmit, onCancel, onUnsaved }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [birthYear, setBirthYear] = useState(initial?.birthYear?.toString() ?? '')
  const [deathYear, setDeathYear] = useState(initial?.deathYear?.toString() ?? '')
  const [place, setPlace] = useState(initial?.place ?? '')
  const [bio, setBio] = useState(initial?.bio ?? '')
  const [busy, setBusy] = useState(false)

  const details: PersonDetails = {
    name: name.trim(),
    // Not asked for, but kept if it was recorded before.
    gender: initial?.gender ?? 'unspecified',
    birthYear: birthYear ? Number(birthYear) : undefined,
    deathYear: deathYear ? Number(deathYear) : undefined,
    place: place.trim() || undefined,
    bio: bio.trim() || undefined,
  }
  const unsaved = !initial || (Object.keys(details) as (keyof PersonDetails)[]).some((k) => details[k] !== initial[k])
  useEffect(() => {
    onUnsaved?.(unsaved)
    return () => onUnsaved?.(false)
  }, [unsaved])

  const yearInput = (label: string, value: string, set: (v: string) => void) => (
    <label>
      {label}
      <input
        className="field mt-1"
        type="number"
        min={LIMITS.minYear}
        max={LIMITS.maxYear}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        await onSubmit(details)
        setBusy(false)
      }}
    >
      <label>
        Name
        <input
          className="field mt-1"
          required
          pattern=".*\S.*"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        {yearInput('Birth year', birthYear, setBirthYear)}
        {yearInput('Death year', deathYear, setDeathYear)}
      </div>
      <label>
        Lives or lived in
        <input className="field mt-1" maxLength={LIMITS.place} value={place} onChange={(e) => setPlace(e.target.value)} />
      </label>
      <label>
        Short bio (optional)
        <textarea className="field mt-1" rows={3} maxLength={LIMITS.bio} value={bio} onChange={(e) => setBio(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={busy || !unsaved}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
