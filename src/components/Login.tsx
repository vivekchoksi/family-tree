import { useState } from 'react'
import { api } from '../api'
import { SITE_TITLE } from '../site'
import { Footer } from './Footer'

export function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="flex h-full flex-col bg-white text-neutral-900">
    <form
      className="mx-auto mt-16 flex w-full max-w-sm flex-1 flex-col gap-3 px-4"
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
      <h1 className="text-xl font-bold">{SITE_TITLE}</h1>
      <label>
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
        Open
      </button>
      <p role="alert" className="text-red-800">
        {message}
      </p>
    </form>
      <Footer />
    </div>
  )
}
