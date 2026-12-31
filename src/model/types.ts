export const SCHEMA_VERSION = 1

export type Gender = 'male' | 'female' | 'unspecified'

export interface Person {
  id: string
  name: string
  gender: Gender
  /** 0-2 parents, any genders */
  parentIds: string[]
  birthYear?: number
  deathYear?: number
  place?: string
  bio?: string
}

/** The fields a person edits in the form. Relationships are changed separately. */
export type PersonDetails = Omit<Person, 'id' | 'parentIds'>

export interface Tree {
  schemaVersion: typeof SCHEMA_VERSION
  people: Record<string, Person>
  /** Partners. Each pair is stored once, in either order. */
  couples: [string, string][]
}

export const LIMITS = {
  people: 1000,
  name: 120,
  place: 120,
  bio: 500,
  minYear: 1,
  maxYear: 2100,
  documentBytes: 1_000_000,
} as const

export const emptyTree = (): Tree => ({ schemaVersion: SCHEMA_VERSION, people: {}, couples: [] })
