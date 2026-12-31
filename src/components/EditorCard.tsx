import { useState } from 'react'
import { EDITOR_LIMITS, parseEditor, type Editor } from '../model/editor'
import { readEditor, readName } from '../preferences'

interface Props {
  onSave: (editor: Editor) => void
  onViewOnly: () => void
}

export function EditorCard({ onSave, onViewOnly }: Props) {
  const [name, setName] = useState(readName)
  const [email, setEmail] = useState(() => readEditor()?.email ?? '')
  const [message, setMessage] = useState('')

  return (
    <form
      noValidate
      aria-labelledby="editor-title"
      className="absolute top-3 left-1/2 z-10 flex w-[calc(100%-1.5rem)] max-w-xs -translate-x-1/2 flex-col gap-2 rounded-lg border border-stone-300 bg-white p-4 shadow-xl"
      onSubmit={(event) => {
        event.preventDefault()
        const editor = parseEditor(name, email)
        if (editor) onSave(editor)
        else setMessage('Enter your name and a valid email.')
      }}
    >
      <h2 id="editor-title" className="font-semibold">
        Who’s editing?
      </h2>
      <p className="text-xs text-stone-500">Your name and email are only used to track changes.</p>
      <label className="text-sm">
        Name
        <input
          className="field mt-1"
          autoComplete="name"
          maxLength={EDITOR_LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Email
        <input
          className="field mt-1"
          type="email"
          autoComplete="email"
          maxLength={EDITOR_LIMITS.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}
      <button className="btn-primary">Start editing</button>
      <button type="button" className="cursor-pointer text-sm text-stone-600 underline" onClick={onViewOnly}>
        View only
      </button>
    </form>
  )
}
