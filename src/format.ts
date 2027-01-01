import type { Person } from './model/types'

export function lifespan({ birthYear, deathYear }: Person): string {
  if (birthYear && deathYear) return `${birthYear} – ${deathYear}`
  if (birthYear) return `b. ${birthYear}`
  if (deathYear) return `d. ${deathYear}`
  return ''
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ENTITIES[c]!)

/** For matching names regardless of accents and capitals. */
export const normalise = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export const firstName = (name: string) => name.trim().split(/\s+/)[0]!
