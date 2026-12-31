import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, ApiError, type Saved } from './api'
import { Footer } from './components/Footer'
import { EditorCard } from './components/EditorCard'
import { History } from './components/History'
import { Login } from './components/Login'
import { PersonForm } from './components/PersonForm'
import { PersonPanel } from './components/PersonPanel'
import { SearchBar } from './components/SearchBar'
import { Tips } from './components/Tips'
import { TreeChart } from './components/TreeChart'
import { branchOf } from './model/branch'
import { addPerson } from './model/mutations'
import { overviewRoot } from './model/overview'
import { hasPerson } from './model/relations'
import type { Tree } from './model/types'
import { readEditor, readTipsSeen, readViewOnly, saveEditor, saveTipsSeen, saveViewOnly } from './preferences'


/** Only random IDs go in the address, never names. */
const readUrl = () => new URLSearchParams(location.search).get('p')

export function App() {
  const [saved, setSaved] = useState<Saved | null>(null)
  const [locked, setLocked] = useState(false)
  const [message, setMessage] = useState('')
  // The spotlighted person, or null for the opening view.
  const [focus, setFocus] = useState(readUrl)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panel, setPanel] = useState<'history' | 'new' | null>(null)
  // Bumped by Reset view so the chart redraws with its original zoom.
  const [resets, setResets] = useState(0)

  // Null means view only.
  const [editor, setEditor] = useState(readEditor)
  const [askEditor, setAskEditor] = useState(() => !readEditor() && !readViewOnly())
  const [tips, setTips] = useState(() => !readTipsSeen())

  const fail = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) setLocked(true)
    else setMessage((e as Error).message)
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
    const onBack = () => setFocus(readUrl())
    addEventListener('popstate', onBack)
    return () => removeEventListener('popstate', onBack)
  }, [load])

  const show = (id: string | null) => {
    history.pushState(null, '', id ? `?p=${id}` : location.pathname)
    setFocus(id)
  }

  const commit = async (request: Promise<Saved>) => {
    try {
      setSaved(await request)
      setMessage('')
      return true
    } catch (e) {
      // Someone else saved: show their version so this change can be redone on top of it.
      if (e instanceof ApiError && e.status === 409) await load()
      fail(e)
      return false
    }
  }

  const focusId = saved && focus && hasPerson(saved.tree, focus) ? focus : null
  // Memoised so the chart only redraws when what it shows changes.
  const shown = useMemo(
    () => (saved && focusId ? branchOf(saved.tree, focusId) : saved?.tree),
    [saved, focusId],
  )
  const root = useMemo(() => saved && overviewRoot(saved.tree), [saved])
  const overviewCount = useMemo(
    () => (saved && root ? Object.keys(branchOf(saved.tree, root).people).length : 0),
    [saved, root],
  )

  if (locked) return <Login onDone={load} />
  if (!saved || !shown) return <p className="p-6">{message || 'Loading…'}</p>

  const { tree, revision } = saved
  const save = async (next: Tree, note: string) => {
    if (!editor) return false
    return commit(api.save(next, revision, editor, note))
  }
  const ids = Object.keys(tree.people)
  const selected = selectedId && hasPerson(tree, selectedId) ? selectedId : null

  /** Show one person's family on its own, with their details. */
  const spotlight = (id: string) => {
    setSelectedId(id)
    setPanel(null)
    show(id)
  }

  const resetView = () => {
    setSelectedId(null)
    setPanel(null)
    setResets((n) => n + 1)
    show(null)
  }

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(tree, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `family-tree-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-full flex-col bg-stone-50 text-stone-900">
      <header className="flex flex-wrap items-center gap-2 border-b border-stone-300 bg-white p-2">
        <h1 className="mr-2 font-semibold">Family tree</h1>
        <SearchBar tree={tree} onPick={spotlight} />
        <button className="btn" onClick={resetView}>
          Reset view
        </button>
        {editor && (
          <button
            className="btn"
            onClick={() => {
              setPanel('new')
              setSelectedId(null)
            }}
          >
            + Person
          </button>
        )}
        <button className="btn" onClick={() => setPanel('history')}>
          History
        </button>
        <button className="btn" onClick={exportJson} title="Save a copy of the whole tree to your computer">
          Download JSON
        </button>
        <button className="btn" aria-label="Tips" title="Tips" onClick={() => setTips(true)}>
          ?
        </button>
        <button className={editor ? 'btn ml-auto' : 'btn-primary ml-auto'} onClick={() => setAskEditor(true)}>
          {editor ? `Editing as ${editor.name}` : 'Start editing'}
        </button>
      </header>

      {message && (
        <div role="alert" className="flex justify-between bg-amber-100 px-3 py-2 text-sm">
          {message}
          <button className="cursor-pointer underline" onClick={() => setMessage('')}>
            Dismiss
          </button>
        </div>
      )}
      {focusId && (
        <div className="flex items-center justify-between bg-emerald-100 px-3 py-2 text-sm">
          <span>
            Spotlight on <strong>{tree.people[focusId]!.name}</strong> · {Object.keys(shown.people).length} of{' '}
            {ids.length} people
          </span>
          <button className="btn" onClick={resetView}>
            Back to full tree
          </button>
        </div>
      )}

      {!focusId && overviewCount > 0 && overviewCount < ids.length && (
        <p className="px-3 py-1 text-xs text-stone-500">
          Showing {overviewCount} of {ids.length} people. Search to find the others.
        </p>
      )}

      <main className="flex min-h-0 flex-1 max-md:flex-col">
        <div className="relative min-h-0 min-w-0 flex-1">
          {ids.length === 0 ? (
            <p className="p-6 text-stone-600">The tree is empty. Use “+ Person” to add the first one.</p>
          ) : (
            <TreeChart
              key={resets}
              tree={shown}
              focusId={focusId ?? root ?? ids[0]!}
              spotlightId={focusId}
              onSelect={spotlight}
            />
          )}
          {askEditor ? (
            <EditorCard
              onSave={(next) => {
                saveEditor(next)
                setEditor(next)
                setAskEditor(false)
              }}
              onViewOnly={() => {
                // Someone already editing who opens the card can switch to viewing.
                saveViewOnly()
                setEditor(null)
                setPanel(null)
                setAskEditor(false)
              }}
            />
          ) : (
            tips && (
              <Tips
                onClose={() => {
                  saveTipsSeen()
                  setTips(false)
                }}
              />
            )
          )}
        </div>

        {panel === 'history' ? (
          <History
            current={revision}
            onClose={() => setPanel(null)}
            onError={fail}
            onRestore={editor ? (id) => commit(api.restore(id, revision, editor)) : undefined}
          />
        ) : panel === 'new' && editor ? (
          <aside className="overflow-y-auto border-stone-300 bg-white p-4 max-md:max-h-[55%] max-md:border-t md:w-80 md:border-l">
            <h2 className="mb-2 text-lg font-semibold">New person</h2>
            <PersonForm
              submitLabel="Add"
              onCancel={() => setPanel(null)}
              onSubmit={async (details) => {
                const id = crypto.randomUUID()
                const ok = await save(addPerson(tree, details, id), `Added ${details.name}`)
                if (ok) {
                  setPanel(null)
                  setSelectedId(id)
                  show(id)
                }
                return ok
              }}
            />
          </aside>
        ) : (
          selected && (
            <PersonPanel
              key={selected}
              tree={tree}
              id={selected}
              canEdit={editor !== null}
              onSave={save}
              onSelect={spotlight}
              onClose={() => setSelectedId(null)}
              onError={setMessage}
            />
          )
        )}
      </main>
      <Footer />
    </div>
  )
}
