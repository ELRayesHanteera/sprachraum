import { createEmptyCard, fsrs } from 'ts-fsrs'
import {
  counts,
  decodeKey,
  eligible,
  earned,
  fields,
  itemKey,
  total,
  uid,
  type Study,
  type Entry,
  type Item,
  type Task,
  type Mark,
  type Field,
} from './model'

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: false })
export const cost = {
  talk: 25,
  review: 15,
  learn: 15,
  grammar: 10,
  listen: 10,
  speak: 10,
  repair: 5,
  read: 10,
  exam: 20,
}
const reviewSize = 24
export function observe(
  s: Study,
  task: Task,
  item: Item,
  rating: Mark,
  evidence = '',
  fromReport = false,
  at = Date.now(),
) {
  const k = itemKey(item),
    old = s.memory[k]
  const date = new Date(Math.max(old?.last_review ?? 0, at))
  const before = old
    ? { ...old, due: new Date(old.due), last_review: new Date(old.last_review) }
    : createEmptyCard(date)
  const { card } = scheduler.next(before, date, rating)
  s.memory[k] = { ...card, due: +card.due, last_review: +date }
  s.observations.push({
    ...item,
    rating,
    session: s.session,
    source: fromReport ? 'report' : 'self',
    evidence: evidence.slice(0, 500),
    task: task.id,
    mode: fromReport ? task.mode : 'other',
    at: +date,
  })
}
export function due(s: Study, at = Date.now()) {
  const active = new Set(s.errors.filter((e) => !e.archived).map((e) => e.id))
  const keys = Object.keys(s.memory).filter(
    (k) => s.memory[k].due <= at && (!k.startsWith('repair|') || active.has(decodeKey(k).word)),
  )
  const urgency = (k: string) =>
    (at - s.memory[k].due) / (86400000 * Math.max(0.2, s.memory[k].stability))
  keys.sort((a, b) => urgency(b) - urgency(a))
  const lanes = [[], [], []] as string[][]
  for (const k of keys) {
    const d = s.memory[k].difficulty
    lanes[d < 4 ? 0 : d < 8 ? 1 : 2].push(k)
  }
  const order = [1, 0, 1, 2, 1],
    idx = [0, 0, 0]
  return keys.map((_, i) => {
    const preferred = order[i % 5],
      lane =
        lanes[preferred].length > idx[preferred]
          ? preferred
          : idx.findIndex((n, b) => n < lanes[b].length)
    return decodeKey(lanes[lane][idx[lane]++])
  })
}
export function makeTask(field: Field, index: number, items: Item[] = []): Task {
  return {
    id: uid(),
    field,
    index,
    items,
    step: 0,
    points: cost[field],
    done: false,
    notes: '',
    checks: [],
    mode: 'spoken',
    results: [],
  }
}
export const testDue = (s: Study) =>
  s.cursors.exam === 0 || s.session - (s.assessments.at(-1)?.session ?? 0) >= 8
const nextIndex = (s: Study, f: Field) =>
  s.cursors[f] + s.tasks.filter((t) => !t.done && t.field === f).length
// Time advances memory, never a curriculum checkpoint. Each visit preserves in-progress IDs.
export function plan(s: Study, deck: Entry[], at = Date.now()) {
  const started = s.tasks.length > 0
  const planned = new Set(s.tasks.flatMap((t) => t.items.map(itemKey)))
  const waiting = due(s, at).filter((i) => !planned.has(itemKey(i)))
  const ordinary = waiting.filter((i) => i.skill !== 'repair' && i.skill !== 'grammar')
  const fixes = s.errors
    .filter((e) => !e.archived)
    .map((e) => ({ word: e.id, skill: 'repair' }) as Item)
    .filter((i) => !planned.has(itemKey(i)) && (!s.memory[itemKey(i)] || s.memory[itemKey(i)].due <= at))
  const add = (f: Field, items: Item[] = [], idx = nextIndex(s, f)) => {
    if (total(s) + cost[f] > 100) return false
    s.tasks.push(makeTask(f, idx, items))
    for (const i of items) planned.add(itemKey(i))
    return true
  }
  const has = (f: Field) => s.tasks.some((t) => t.field === f)
  const reviews = () => {
    const allowance = 1 + Number(s.pending.review > 0 || ordinary.length > reviewSize)
    for (
      let i = s.tasks.filter((t) => t.field === 'review').length;
      i < allowance && ordinary.length;
      i++
    ) {
      const next = ordinary.slice(0, reviewSize)
      if (add('review', next)) ordinary.splice(0, next.length)
    }
  }
  if (started) {
    // On a return visit an unused batch of new material may yield its place to due work.
    const untouched = s.tasks.find(
      (t) => t.field === 'learn' && !t.done && !t.step && !t.attempt && !t.notes && !t.checks.length,
    )
    if (untouched && ordinary.length && !has('review') && total(s) + cost.review > 100)
      s.tasks = s.tasks.filter((q) => q !== untouched)
    reviews()
    if (!has('repair') && fixes.length) add('repair', fixes.slice(0, 4))
    return
  }
  if (testDue(s)) add('exam')
  reviews()
  if (fixes.length) add('repair', fixes.slice(0, 4))
  const overdueGrammar = waiting.find((i) => i.skill === 'grammar')
  const fresh = deck.filter((w) => !s.memory['recall|' + w.word] && !planned.has('recall|' + w.word))
  const lanes: Field[] = ['talk', 'grammar', 'listen', 'speak', 'read', 'learn']
  // Old tasks go first. Reduce new material when many reviews compete for today.
  lanes.sort((a, b) => s.pending[b] - s.pending[a])
  for (const f of lanes) {
    if (has(f)) continue
    if (f === 'learn') {
      if (!fresh.length || ordinary.length > reviewSize) continue
      add(
        f,
        fresh.slice(0, ordinary.length ? 5 : 12).map((w) => ({ word: w.word, skill: 'recall' })),
      )
    } else if (f === 'grammar' && overdueGrammar) {
      add(f, [overdueGrammar], Number(overdueGrammar.word))
    } else if (f === 'grammar') {
      const idx = s.cursors.grammar
      add(f, [{ word: String(idx), skill: 'grammar' }])
    } else if (f === 'talk') {
      // A few opportunities, never a script. Conversation skills have their own memory.
      const targets = [
        ...new Set([
          ...ordinary.map((i) => i.word),
          ...s.observations
            .slice(-24)
            .filter((o) => o.skill !== 'repair' && o.skill !== 'grammar' && o.rating <= 2)
            .map((o) => o.word),
        ]),
      ]
      add(
        f,
        targets.slice(0, 4).map((word) => ({ word, skill: 'speaking' })),
      )
    } else add(f)
  }
}
export function complete(s: Study, t: Task) {
  if (t.done) return
  t.done = true
  if (t.field !== 'grammar' || t.index === s.cursors.grammar) s.cursors[t.field]++
  s.pending[t.field] = 0
}
export function finish(s: Study, deck: Entry[], at = Date.now()) {
  if (!eligible(s)) return
  const completed = s.tasks.filter((t) => t.done)
  s.history.push({
    session: s.session,
    finished: at,
    points: earned(s),
    work: completed.map((t) => t.field),
    notes: completed
      .filter((t) => t.notes)
      .map((t) => t.notes)
      .join(' / ')
      .slice(0, 500),
  })
  const outstanding = s.tasks.filter((t) => !t.done)
  const previous = s.pending
  s.pending = counts()
  for (const f of fields) {
    if (!completed.some((t) => t.field === f) && f !== 'exam')
      s.pending[f] = Math.min(previous[f] + 1, 100)
  }
  const held = outstanding.filter(
    (t) => t.step || t.attempt || t.notes || t.checks.length || t.field === 'exam' || t.field === 'talk',
  )
  // Reserve in-progress tasks before filling space. Empty work is regenerated at its cursor.
  s.tasks = []
  s.session++
  plan(s, deck, at)
  const fresh = s.tasks
  s.tasks = [...held]
  for (const t of fresh) {
    if (total(s) + t.points > 100) continue
    if (t.field === 'review' || t.field === 'repair') {
      const prior = new Set(s.tasks.flatMap((q) => q.items.map(itemKey)))
      t.items = t.items.filter((i) => !prior.has(itemKey(i)))
      if (!t.items.length) continue
    } else if (held.some((q) => q.field === t.field)) continue
    s.tasks.push(t)
  }
  // Fill vacancies left by a smaller carried batch.
  plan(s, deck, at)
}
