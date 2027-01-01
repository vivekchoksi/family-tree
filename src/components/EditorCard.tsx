import { useEffect, useRef, useState } from 'react'
import { EDITOR_LIMITS, parseEditor, type Editor } from '../model/editor'
import { readEditor, readName } from '../preferences'

interface Props {
  onSave: (editor: Editor) => void
  onClose: () => void
}

/** Asked once per device, the first time someone changes something. */
export function EditorCard({ onSave, onClose }: Props) {
  const [name, setName] = useState(readName)
  const [email, setEmail] = useState(() => readEditor()?.email ?? '')
  const [message, setMessage] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="editor-title"
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-[10px] border border-neutral-700 bg-white p-5 text-neutral-900 backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const editor = parseEditor(name, email)
          if (editor) onSave(editor)
          else setMessage('Enter your name and a valid email.')
        }}
      >
        <h2 id="editor-title" className="text-xl font-bold">
          Before you make a change
        </h2>
        <p>Your name and email let the family see who changed what. This device will remember them.</p>
        <label>
          Your name
          <input
            className="field mt-1"
            autoComplete="name"
            maxLength={EDITOR_LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Your email
          <input
            className="field mt-1"
            type="email"
            autoComplete="email"
            maxLength={EDITOR_LIMITS.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <p role="alert" className="text-red-800">
          {message}
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary">Continue</button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  )
}
