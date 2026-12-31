import type { Tree } from './model/types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || !data) {
    throw new ApiError(response.status, data?.error ?? 'The server did not respond properly.')
  }
  return data
}

export interface Saved {
  revision: number
  tree: Tree
}

export interface RevisionInfo {
  id: number
  editor: string
  note: string
  createdAt: string
}

export const api = {
  login: (password: string) => call('login', 'POST', { password }),
  load: () => call<Saved>('tree'),
  save: (tree: Tree, baseRevision: number, editor: string, note: string) =>
    call<Saved>('tree', 'PUT', { tree, baseRevision, editor, note }),
  revisions: () => call<{ revisions: RevisionInfo[] }>('revisions'),
  restore: (id: number, baseRevision: number, editor: string) =>
    call<Saved>(`revisions/${id}/restore`, 'POST', { baseRevision, editor }),
}
