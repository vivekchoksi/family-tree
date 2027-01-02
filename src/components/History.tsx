import { useEffect, useState } from 'react'
import { api, type RevisionInfo } from '../api'

interface Props {
  current: number
  onBack: () => void
  onRestore: (id: number) => void
  onError: (e: unknown) => void
}

export function History({ current, onBack, onRestore, onError }: Props) {
  const [revisions, setRevisions] = useState<RevisionInfo[] | null>(null)

  useEffect(() => {
    api.revisions().then((r) => setRevisions(r.revisions), onError)
  }, [current])

  return (
    <div className="mx-auto w-full max-w-xl">
      <button className="btn mb-4" onClick={onBack}>
        Back to tree
      </button>
      <h2 className="mb-4 text-xl font-bold">History of changes</h2>
      {!revisions && <p>Loading…</p>}
      <ul className="flex flex-col gap-3">
        {revisions?.map((r) => (
          <li key={r.id} className="rounded-lg border border-slate-300 bg-white p-4">
            <div>{r.note}</div>
            <div className="text-[0.9rem] text-slate-600">
              {r.editor}, {new Date(r.createdAt).toLocaleString()}
            </div>
            {r.id === current ? (
              <span className="text-[0.9rem] font-bold">Current version</span>
            ) : (
              <button
                className="btn mt-2"
                onClick={() => {
                  if (confirm('Go back to this version? Later changes stay in History.')) onRestore(r.id)
                }}
              >
                Go back to this version
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
