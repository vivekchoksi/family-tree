import { useState } from 'react'
import { LIMITS, type Gender, type PersonDetails } from '../model/types'

interface Props {
  initial?: PersonDetails
  submitLabel: string
  onSubmit: (details: PersonDetails) => Promise<boolean>
  onCancel?: () => void
}

export function PersonForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [gender, setGender] = useState<Gender>(initial?.gender ?? 'unspecified')
  const [birthYear, setBirthYear] = useState(initial?.birthYear?.toString() ?? '')
  const [deathYear, setDeathYear] = useState(initial?.deathYear?.toString() ?? '')
  const [place, setPlace] = useState(initial?.place ?? '')
  const [bio, setBio] = useState(initial?.bio ?? '')
  const [busy, setBusy] = useState(false)

  const yearInput = (label: string, value: string, set: (v: string) => void) => (
    <label className="text-sm">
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
      className="flex flex-col gap-2"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        await onSubmit({
          name: name.trim(),
          gender,
          birthYear: birthYear ? Number(birthYear) : undefined,
          deathYear: deathYear ? Number(deathYear) : undefined,
          place: place.trim() || undefined,
          bio: bio.trim() || undefined,
        })
        setBusy(false)
      }}
    >
      <label className="text-sm">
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
      <label className="text-sm">
        Gender
        <select className="field mt-1" value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
          <option value="unspecified">Unspecified</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {yearInput('Birth year', birthYear, setBirthYear)}
        {yearInput('Death year', deathYear, setDeathYear)}
      </div>
      <label className="text-sm">
        {deathYear ? 'Last lived in' : 'Current city'}
        <input className="field mt-1" maxLength={LIMITS.place} value={place} onChange={(e) => setPlace(e.target.value)} />
      </label>
      <label className="text-sm">
        Short bio (optional)
        <textarea className="field mt-1" rows={3} maxLength={LIMITS.bio} value={bio} onChange={(e) => setBio(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>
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
