import { stateSchema, type Study } from '../model'

export type Parts = Record<string, unknown>
const lists = [
  'observations',
  'history',
  'assessments',
  'errors',
  'personal',
  'conversations',
  'reports',
] as const
const pageSize = 128
// Spread unrelated cards over bounded buckets, including keys containing punctuation or umlauts.
function bucket(key: string) {
  let n = 0
  for (let i = 0; i < key.length; i++) n = (n * 31 + key.charCodeAt(i)) & 127
  return 'memory.' + n
}

// PostgreSQL jsonb reorders object keys. Array order, in contrast, is significant.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same((a as Parts)[k], (b as Parts)[k]))
  )
}
export function equivalent(a: Study, b: Study) {
  return same({ ...a, revision: 0 }, { ...b, revision: 0 })
}
export function split(s: Study): Parts {
  const { revision, memory, ...rest } = s
  const book: Parts = { ...rest }
  const parts: Parts = { book }
  for (const name of lists) {
    delete book[name]
    for (let i = 0; i < s[name].length; i += pageSize)
      parts[name + '.' + i / pageSize] = s[name].slice(i, i + pageSize)
  }
  for (const [key, value] of Object.entries(memory)) {
    const group = (parts[bucket(key)] ??= Object.create(null)) as Parts
    group[key] = value
  }
  return parts
}
export function difference(base: Study | null, next: Study): Parts {
  const before = base ? split(base) : {}
  const after = split(next)
  const changes: Parts = {}
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!same(before[name], after[name])) changes[name] = after[name] ?? null
  }
  return changes
}
const record = (v: unknown): v is Parts => !!v && typeof v === 'object' && !Array.isArray(v)

export function apply(base: Study | null, patch: Parts): Study {
  const parts: Parts = base ? split(base) : {}
  for (const [name, value] of Object.entries(patch)) {
    if (!/^(book|[a-z]+\.(0|[1-9]\d{0,7}))$/.test(name)) throw Error('Unknown study part')
    if (value === null) delete parts[name]
    else parts[name] = value
  }
  if (!record(parts.book)) throw Error('Incomplete study')
  const memory: Parts = Object.create(null)
  const result: Parts = { ...parts.book, revision: 0, memory }
  delete parts.book
  for (const name of lists) {
    const values: unknown[] = []
    result[name] = values
    for (let i = 0; Object.hasOwn(parts, name + '.' + i); i++) {
      const page = parts[name + '.' + i]
      if (!Array.isArray(page) || page.length > pageSize || values.length !== i * pageSize)
        throw Error('Invalid page')
      values.push(...page)
      delete parts[name + '.' + i]
    }
  }
  for (const [name, group] of Object.entries(parts)) {
    if (!name.startsWith('memory.') || !record(group)) throw Error('Unrecognized study data')
    for (const [key, value] of Object.entries(group)) {
      if (bucket(key) !== name) throw Error('Invalid memory bucket')
      memory[key] = value
    }
  }
  return stateSchema.parse(result)
}
