/** Who is making a change. A label for History, not proof of identity. */
export interface Editor {
  name: string
  email: string
}

export const EDITOR_LIMITS = { name: 80, email: 120 } as const

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Returns a trimmed copy, or null if the name or email is missing or malformed. */
export function parseEditor(name: unknown, email: unknown): Editor | null {
  if (typeof name !== 'string' || typeof email !== 'string') return null
  const editor = { name: name.trim(), email: email.trim() }
  const ok =
    editor.name.length > 0 &&
    editor.name.length <= EDITOR_LIMITS.name &&
    editor.email.length <= EDITOR_LIMITS.email &&
    EMAIL.test(editor.email)
  return ok ? editor : null
}
