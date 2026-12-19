import { initial, stateSchema, itemKey, type Study } from '../model'
import { same, equivalent } from './parts'

// A conflict is a request for a decision. Do not order devices by wall-clock time.
export class Conflict extends Error {}
function pick<T>(base: T, local: T, remote: T): T {
  if (same(local, base) || same(local, remote)) return remote
  if (same(remote, base)) return local
  throw new Conflict('Competing edits')
}
function keys<T extends object>(base: T, local: T, remote: T): T {
  const all = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]) as Set<
    keyof T
  >
  const result = {} as T
  for (const k of all) {
    const v = pick(base[k], local[k], remote[k])
    if (v !== undefined) result[k] = v
  }
  return result
}
function rows<T>(base: T[], local: T[], remote: T[], key: (v: T) => string | number): T[] {
  const map = (rows: T[]) => {
    const m = new Map(rows.map((row) => [key(row), row]))
    if (m.size !== rows.length) throw new Conflict('Duplicate rows')
    return m
  }
  if (same(local, base) || same(local, remote)) return remote
  if (same(remote, base)) return local
  const a = map(base),
    l = map(local),
    r = map(remote)
  const result: T[] = []
  for (const k of new Set([...r.keys(), ...l.keys(), ...a.keys()])) {
    const next = pick(a.get(k), l.get(k), r.get(k))
    if (next !== undefined) result.push(next)
  }
  return result
}
export function fresh(s: Study) {
  return (
    s.session === 1 &&
    !s.personal.length &&
    !s.history.length &&
    !s.errors.length &&
    !s.assessments.length &&
    !s.conversations.length &&
    !s.observations.length &&
    !s.reports.length &&
    !Object.keys(s.memory).length &&
    !Object.values(s.cursors).some(Boolean) &&
    !Object.values(s.pending).some(Boolean) &&
    !s.tasks.some(
      (t) =>
        t.done ||
        t.step ||
        t.notes ||
        t.attempt ||
        t.checks.length ||
        t.results.length ||
        t.mode !== 'spoken',
    )
  )
}

// Opening a book can add a new due batch with a random task ID. Two devices
// doing this independently are not two attempts. Prefer actual work to a
// calendar-only refresh, and never discard a started exercise.
function unchangedWork(base: Study, other: Study) {
  const study = (s: Study) => ({ ...s, revision: 0, settings: null, resume: null, tasks: null })
  if (!same(study(base), study(other))) return false
  const empty = (t: Study['tasks'][number]) =>
    !t.step &&
    !t.done &&
    !t.notes &&
    !t.attempt &&
    !t.results.length &&
    !t.checks.length &&
    t.mode === 'spoken'
  return (
    base.tasks.every((t) => {
      const after = other.tasks.find((q) => q.id === t.id)
      return after ? same(t, after) : t.field === 'learn' && empty(t)
    }) &&
    other.tasks.every(
      (t) =>
        base.tasks.some((q) => q.id === t.id) || (['review', 'repair'].includes(t.field) && empty(t)),
    )
  )
}

function observations(base: Study, local: Study, remote: Study) {
  const n = base.observations.length
  const tail = (s: Study) => {
    if (!same(s.observations.slice(0, n), base.observations)) throw new Conflict('Edited review history')
    return s.observations.slice(n)
  }
  const l = tail(local),
    r = tail(remote)
  // A card's FSRS state and its observations form one unit. Never replay a rating.
  const shared = new Set(r.map(itemKey))
  for (const key of new Set(l.map(itemKey))) {
    if (
      shared.has(key) &&
      !same(
        l.filter((o) => itemKey(o) === key),
        r.filter((o) => itemKey(o) === key),
      )
    )
      throw new Conflict('Same card')
  }
  return [
    ...base.observations,
    ...[...r, ...l.filter((o) => !shared.has(itemKey(o)))].sort((a, b) => a.at - b.at),
  ]
}

export function reconcile(
  base: Study | null,
  local: Study,
  remote: Study,
  localRestore = false,
  remoteRestore = false,
): Study {
  if (equivalent(local, remote)) return remote
  if (!localRestore && base && equivalent(local, base)) return remote
  if (!remoteRestore && base && equivalent(remote, base)) return local
  if (localRestore || remoteRestore) throw new Conflict('Restore overlaps edits')
  if (!base) {
    if (fresh(local))
      return { ...remote, settings: keys(initial().settings, local.settings, remote.settings) }
    if (fresh(remote)) return local
    throw new Conflict('Two independent books')
  }
  if (local.id !== base.id || remote.id !== base.id) throw new Conflict('Different books')
  const settings = keys(base.settings, local.settings, remote.settings)
  if (unchangedWork(base, local)) return { ...remote, settings }
  if (unchangedWork(base, remote)) return { ...local, settings }
  if (local.session !== base.session || remote.session !== base.session)
    throw new Conflict('Session changed')
  const ids = (s: Study) => s.tasks.map((t) => t.id)
  const order = pick(ids(base), ids(local), ids(remote))
  const tasks = rows(base.tasks, local.tasks, remote.tasks, (t) => t.id)
  if (tasks.length !== order.length) throw new Conflict('Plan changed')
  tasks.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  const reports = [...new Set([...remote.reports, ...local.reports])]
  if (local.reports.some((id) => !base.reports.includes(id) && remote.reports.includes(id)))
    throw new Conflict('Same report')
  // The second finished batch in a lane needs its own cursor increment.
  for (const field of new Set(tasks.map((t) => t.field))) {
    const newlyDone = (s: Study) =>
      s.tasks
        .filter((t) => t.field === field && t.done && !base.tasks.find((q) => q.id === t.id)?.done)
        .map((q) => q.id)
    const l = newlyDone(local),
      r = newlyDone(remote)
    if (l.length && r.length && !same(l, r)) throw new Conflict('Overlapping checkpoints')
  }
  const merged = stateSchema.safeParse({
    ...remote,
    tasks,
    settings,
    reports,
    resume: local.resume !== base.resume ? local.resume : remote.resume,
    cursors: keys(base.cursors, local.cursors, remote.cursors),
    pending: keys(base.pending, local.pending, remote.pending),
    memory: keys(base.memory, local.memory, remote.memory),
    observations: observations(base, local, remote),
    personal: rows(base.personal, local.personal, remote.personal, (p) => p.word),
    errors: rows(base.errors, local.errors, remote.errors, (e) => e.id),
    history: pick(base.history, local.history, remote.history),
    assessments: rows(base.assessments, local.assessments, remote.assessments, (a) => a.session),
    conversations: rows(
      base.conversations,
      local.conversations,
      remote.conversations,
      (c) => c.session + '-' + c.index,
    ),
  })
  if (!merged.success) throw new Conflict('Incompatible changes')
  if (!merged.data.resume) delete merged.data.resume
  return merged.data
}
