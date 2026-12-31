import { useState } from 'react'
import { api } from '../api'
import { Footer } from './Footer'

export function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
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
