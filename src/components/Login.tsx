import { useState } from 'react'
import { api } from '../api'
import { readEditorName, saveEditorName } from '../editorName'
import { Footer } from './Footer'

export function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [name, setName] = useState(readEditorName)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="flex h-full flex-col">
    <form
      className="mx-auto mt-24 flex w-full max-w-xs flex-1 flex-col gap-3 px-4"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        try {
          await api.login(password)
          saveEditorName(name)
          onDone()
        } catch (e) {
          setMessage((e as Error).message)
          setBusy(false)
        }
      }}
    >
      <h1 className="text-xl font-semibold">Family tree</h1>
      <label className="text-sm">
        Family password
        <input
          className="field mt-1"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Your name <span className="text-stone-500">(optional)</span>
        <input
          className="field mt-1"
          autoComplete="name"
          maxLength={80}
          aria-describedby="name-hint"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <span id="name-hint" className="mt-1 block text-xs text-stone-500">
          Only used to show who made each edit.
        </span>
      </label>
      <button className="btn-primary" disabled={busy}>
        Unlock
      </button>
      <p role="alert" className="text-sm text-red-700">
        {message}
      </p>
    </form>
      <Footer />
    </div>
  )
}
