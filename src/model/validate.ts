import { LIMITS, SCHEMA_VERSION, type Person, type Tree } from './types'

const ID = /^[A-Za-z0-9-]{1,64}$/

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function fail(message: string): never {
  throw new Error(message)
}

function text(value: unknown, max: number, label: string): string | undefined {
  if (value === undefined || value === '') return undefined
  if (typeof value !== 'string') fail(`${label} must be text.`)
  if (value.length > max) fail(`${label} is longer than ${max} characters.`)
  return value.trim() || undefined
}

function year(value: unknown, label: string): number | undefined {
  if (value === undefined) return undefined
  if (!Number.isInteger(value)) fail(`${label} must be a whole year.`)
  const n = value as number
  if (n < LIMITS.minYear || n > LIMITS.maxYear) fail(`${label} is out of range.`)
  return n
}

function parsePerson(key: string, raw: unknown): Person {
  if (!ID.test(key) || !isObject(raw) || raw.id !== key) fail('A person has an invalid ID.')
  const name = text(raw.name, LIMITS.name, 'Name') ?? fail('Every person needs a name.')
  const { gender, parentIds } = raw
  if (gender !== 'male' && gender !== 'female' && gender !== 'unspecified') {
    fail(`${name}: invalid gender.`)
  }
  if (
    !Array.isArray(parentIds) ||
    parentIds.length > 2 ||
    !parentIds.every((x) => typeof x === 'string') ||
    new Set(parentIds).size !== parentIds.length
  ) {
    fail(`${name}: a person can have at most two different parents.`)
  }
  const birthYear = year(raw.birthYear, `${name}: birth year`)
  const deathYear = year(raw.deathYear, `${name}: death year`)
  if (birthYear && deathYear && deathYear < birthYear) fail(`${name}: died before being born.`)
  const place = text(raw.place, LIMITS.place, `${name}: place`)
  const bio = text(raw.bio, LIMITS.bio, `${name}: bio`)
  return {
    id: key,
    name,
    gender,
    parentIds: [...(parentIds as string[])],
    ...(birthYear && { birthYear }),
    ...(deathYear && { deathYear }),
    ...(place && { place }),
    ...(bio && { bio }),
  }
}

function assertNoLoops(people: Record<string, Person>) {
  const done = new Set<string>()
  const path = new Set<string>()
  const visit = (id: string) => {
    if (done.has(id)) return
    if (path.has(id)) fail('Someone is listed as their own ancestor.')
    path.add(id)
    people[id]!.parentIds.forEach(visit)
    path.delete(id)
    done.add(id)
  }
  Object.keys(people).forEach(visit)
}

/** Checks untrusted input and returns a clean copy. Throws with a readable message. */
export function parseTree(input: unknown): Tree {
  if (!isObject(input) || input.schemaVersion !== SCHEMA_VERSION) fail('Unknown tree format.')
  if (!isObject(input.people) || !Array.isArray(input.couples)) fail('Unknown tree format.')
  const entries = Object.entries(input.people)
  if (entries.length > LIMITS.people) fail(`The tree is limited to ${LIMITS.people} people.`)
  const people = Object.fromEntries(entries.map(([k, v]) => [k, parsePerson(k, v)]))
  const exists = (id: unknown) => typeof id === 'string' && Object.hasOwn(people, id)

  for (const p of Object.values(people)) {
    if (!p.parentIds.every((x) => x !== p.id && exists(x))) fail(`${p.name}: unknown parent.`)
  }
  assertNoLoops(people)

  const seen = new Set<string>()
  const couples = input.couples.map((pair: unknown): [string, string] => {
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] || !pair.every(exists)) {
      fail('A partner link is invalid.')
    }
    const [a, b] = pair as [string, string]
    const key = [a, b].sort().join('|')
    if (seen.has(key)) fail('A partner link is listed twice.')
    seen.add(key)
    return [a, b]
  })

  return { schemaVersion: SCHEMA_VERSION, people, couples }
}
