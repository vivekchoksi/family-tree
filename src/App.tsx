import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, ApiError, type Saved } from './api'
import { EditorCard } from './components/EditorCard'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { History } from './components/History'
import { Login } from './components/Login'
import { PersonForm } from './components/PersonForm'
import { PersonPage } from './components/PersonPage'
import { SearchBar } from './components/SearchBar'
import { Tips } from './components/Tips'
import type { Editor } from './model/editor'
import { addPerson } from './model/mutations'
import { hasPerson } from './model/relations'
import { startPerson } from './model/start'
import type { Tree } from './model/types'
import { forgetEditor, readEditor, readTipsSeen, saveEditor, saveTipsSeen } from './preferences'
import { DEFAULT_PERSON } from './site'

/** The person in the address, or null for the default one. Only random IDs go there, never names. */
const readUrl = () => new URLSearchParams(location.search).get('p')

const toUrl = (id: string | null) => (id ? `?p=${encodeURIComponent(id)}` : location.pathname)

interface Notice {
  text: string
  /** How to reverse the change. Only works while `after` is still the newest version. */
  undo?: { before: number; after: number; place: string | null }
}

export function App() {
  const [saved, setSaved] = useState<Saved | null>(null)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [place, setPlace] = useState(readUrl)
  const [panel, setPanel] = useState<'history' | 'new' | null>(null)
  // Counts moves. Each one opens a fresh page, so Reset view also closes a half-filled form.
  const [moves, setMoves] = useState(0)
  // Whether the details on screen have changes that are not saved yet.
  const unsaved = useRef(false)
  const [tips, setTips] = useState(() => !readTipsSeen())
  const page = useRef<HTMLDivElement>(null)

  const [editor, setEditor] = useState(readEditor)
  // Also kept in a ref, so an action that was waiting for a name can use it at once.
  const editorRef = useRef(editor)
  // What to do once we know who is editing. Null when we are not asking.
  const [waiting, setWaiting] = useState<{ action: () => void } | null>(null)

  const fail = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) setLocked(true)
    else setError((e as Error).message)
  }, [])

  const load = useCallback(async () => {
    try {
      setSaved(await api.load())
      setLocked(false)
    } catch (e) {
      fail(e)
    }
  }, [fail])

  useEffect(() => {
    void load()
    const onBack = () => {
      setPlace(readUrl())
      setPanel(null)
      setMoves((n) => n + 1)
    }
    addEventListener('popstate', onBack)
    return () => removeEventListener('popstate', onBack)
  }, [load])

  useEffect(() => {
    // In braces because newer browsers return a promise, which React would take for a cleanup function.
    void page.current?.scrollTo(0, 0)
  }, [place, panel])

  const tree = saved?.tree
  const start = useMemo(() => tree && startPerson(tree, DEFAULT_PERSON), [tree])
  const known = tree && place && hasPerson(tree, place) ? place : null

  if (locked) return <Login onDone={load} />
  if (!saved || !tree) return <p className="p-6">{error || 'Loading…'}</p>

  /** False if there are unsaved details and the visitor chose to stay. */
  const mayLeave = () => !unsaved.current || confirm('Leave without saving your changes to this person?')

  const go = (next: string | null) => {
    if (!mayLeave()) return
    if (toUrl(next) !== toUrl(place)) history.pushState(null, '', toUrl(next))
    setPlace(next)
    setPanel(null)
    setMoves((n) => n + 1)
  }

  /** Sends one change to the server and offers to undo it. */
  const commit = async (send: (editor: Editor) => Promise<Saved>, text: string, canUndo = true) => {
    const by = editorRef.current
    if (!by || busy) return false
    setBusy(true)
    try {
      const next = await send(by)
      // Revision 0 is the empty tree before anything was saved, so it cannot be restored.
      const undo = canUndo && saved.revision > 0 ? { before: saved.revision, after: next.revision, place } : undefined
      setSaved(next)
      setError('')
      setNotice({ text, undo })
      return true
    } catch (e) {
      // Someone else saved: show their version so this change can be redone on top of it.
      if (e instanceof ApiError && e.status === 409) await load()
      fail(e)
      return false
    } finally {
      setBusy(false)
    }
  }

  const change = async (make: () => Tree, note: string) => {
    let next: Tree
    try {
      next = make()
    } catch (e) {
      setError((e as Error).message)
      return false
    }
    return commit((by) => api.save(next, saved.revision, by, note), `${note}.`)
  }

  const withEditor = (action: () => void) => (editorRef.current ? action() : setWaiting({ action }))

  const setWho = (next: Editor | null) => {
    if (next) saveEditor(next)
    else forgetEditor()
    editorRef.current = next
    setEditor(next)
  }

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(tree, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `family-tree-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const addFirst = () => withEditor(() => setPanel('new'))
  const menu = [
    { label: 'History of changes', action: () => mayLeave() && setPanel('history') },
    { label: 'Download a copy', action: exportJson },
    ...(editor
      ? [
          { label: `Editing as ${editor.name}. Change`, action: () => setWaiting({ action: () => {} }) },
          { label: 'Forget my name on this device', action: () => setWho(null) },
        ]
      : []),
  ]

  const undo = notice?.undo?.after === saved.revision ? notice.undo : undefined
  const personId = known ?? start

  /** The tree and side panel fill the window, and the panel scrolls by itself. */
  const onPerson = !panel && Boolean(personId)

  const content = () => {
    if (panel === 'history') {
      return (
        <History
          current={saved.revision}
          onBack={() => setPanel(null)}
          onError={fail}
          onRestore={(id) =>
            withEditor(() => void commit((by) => api.restore(id, saved.revision, by), 'Went back to an earlier version.'))
          }
        />
      )
    }
    if (panel === 'new') {
      return (
        <div className="mx-auto w-full max-w-md">
          <h2 className="mb-4 text-xl font-bold">Add someone</h2>
          <PersonForm
            submitLabel="Add"
            onCancel={() => setPanel(null)}
            onSubmit={async (details) => {
              const id = crypto.randomUUID()
              const ok = await change(() => addPerson(tree, details, id), `Added ${details.name}`)
              if (ok) go(id)
              return ok
            }}
          />
        </div>
      )
    }
    if (!personId) {
      return (
        <div className="text-center">
          <p className="mb-4">The tree is empty.</p>
          <button className="btn-primary" onClick={addFirst}>
            Add the first person
          </button>
        </div>
      )
    }
    return (
      <PersonPage
        key={`${personId} ${moves}`}
        tree={tree}
        id={personId}
        centerId={start ?? personId}
        takeFocus={moves > 0}
        onChange={change}
        onEdit={withEditor}
        onSelect={go}
        onUnsaved={(next) => {
          unsaved.current = next
        }}
      />
    )
  }

  return (
    <div className="flex h-full flex-col bg-white text-slate-800">
      <header className="relative z-20 shrink-0 border-b border-slate-200 bg-slate-50 p-3">
        <Header menu={menu} onTips={() => setTips(true)}>
          <SearchBar tree={tree} onPick={go} />
          <button className="btn shrink-0 whitespace-nowrap max-md:px-2.5" onClick={() => go(null)}>
            Reset view
          </button>
        </Header>
      </header>

      <div role="alert" className="shrink-0">
        {error && (
          <div className="flex items-center justify-between gap-3 border-b border-slate-300 bg-red-100 px-4 py-2">
            {error}
            <button className="btn" onClick={() => setError('')}>
              OK
            </button>
          </div>
        )}
      </div>
      <div role="status" className="shrink-0">
        {notice && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2">
            <span className="min-w-0 break-words">{notice.text}</span>
            <span className="flex gap-3">
              {undo && (
                <button
                  className="btn"
                  disabled={busy}
                  onClick={async () => {
                    const ok = await commit((by) => api.restore(undo.before, saved.revision, by), 'Undone.', false)
                    if (ok) go(undo.place)
                  }}
                >
                  Undo
                </button>
              )}
              <button className="btn" onClick={() => setNotice(null)}>
                OK
              </button>
            </span>
          </div>
        )}
      </div>

      <div ref={page} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <main className={`flex w-full flex-auto flex-col ${onPerson ? 'shrink-0 md:min-h-0 md:shrink' : 'shrink-0 p-4'}`}>
          {content()}
        </main>
      </div>
      <Footer />

      {tips && (
        <Tips
          onClose={() => {
            saveTipsSeen()
            setTips(false)
          }}
        />
      )}
      {waiting && (
        <EditorCard
          onClose={() => setWaiting(null)}
          onSave={(next) => {
            setWho(next)
            setWaiting(null)
            waiting.action()
          }}
        />
      )}
    </div>
  )
}
