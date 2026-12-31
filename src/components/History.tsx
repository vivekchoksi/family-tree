import { useEffect, useState } from 'react'
import { api, type RevisionInfo } from '../api'

interface Props {
  current: number
  /** Absent in view-only mode. */
  onRestore?: (id: number) => Promise<boolean>
  onClose: () => void
  onError: (e: unknown) => void
}

export function History({ current, onRestore, onClose, onError }: Props) {
  const [revisions, setRevisions] = useState<RevisionInfo[] | null>(null)

  useEffect(() => {
    api.revisions().then((r) => setRevisions(r.revisions), onError)
  }, [current])

  return (
    <aside className="flex flex-col gap-3 overflow-y-auto border-stone-300 bg-white p-4 max-md:max-h-[55%] max-md:border-t md:w-80 md:border-l">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">History</h2>
        <button className="btn" onClick={onClose}>
          Close
        </button>
      </div>
      {!revisions && <p className="text-sm">Loading…</p>}
      <ul className="flex flex-col gap-2">
        {revisions?.map((r) => (
          <li key={r.id} className="rounded-md border border-stone-200 p-2 text-sm">
            <div>{r.note}</div>
            <div className="text-xs text-stone-500">
              {r.editor} · {new Date(r.createdAt).toLocaleString()}
            </div>
            {r.id === current && <span className="text-xs text-emerald-700">Current version</span>}
            {r.id !== current && onRestore && (
              <button
                className="btn mt-1"
                onClick={() => {
                  if (confirm('Restore this version? Later changes stay in History.')) void onRestore(r.id)
                }}
              >
                Restore
              </button>
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}
