import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, stateSchema, total, itemKey, type Entry } from '../src/model'
import { due, plan, observe, complete, finish, makeTask } from '../src/scheduler'
const deck = Array.from({ length: 500 }, (_, i) => ({ word: 'w' + i, rank: i + 1 }) as Entry)
const day = 86400000,
  at = Date.UTC(2026, 11, 17)
test('opening, waiting and refreshing never advance a checkpoint', () => {
  const s = initial()
  plan(s, deck, at)
  const copy = structuredClone(s)
  plan(s, deck, at + day * 5)
  finish(s, deck)
  assert.deepEqual(s, copy)
  const learn = s.tasks.find((t) => t.field === 'learn')!
  learn.step = 2
  const talk = s.tasks.find((t) => t.field === 'talk')!
  complete(s, talk)
  complete(s, talk)
  finish(s, deck, at + day * 5)
  assert.equal(s.session, 2)
  assert.equal(s.cursors.talk, 1)
  assert.equal(s.tasks.find((t) => t.field === 'learn')?.step, 2)
  assert.equal(s.cursors.learn, 0)
  assert.ok(total(s) <= 100)
})
test('FSRS uses real elapsed time, separates skills and preserves backup dates', () => {
  const s = initial(),
    t = makeTask('learn', 0),
    item = { word: 'Anfang', skill: 'article' } as const
  observe(s, t, item, 1, '', false, at)
  observe(s, t, { ...item, skill: 'recall' }, 4, '', false, at)
  const next = stateSchema.parse(JSON.parse(JSON.stringify(s)))
  assert.equal(due(next, at).length, 0)
  assert.equal(due(next, at + day * 2).length, 1)
  observe(next, t, item, 3, '', false, at + day * 5)
  assert.equal(next.memory[itemKey(item)].reps, 2)
  assert.ok(next.memory[itemKey(item)].due > at + day * 5)
})
test('catch-up gives two distinct review batches, never five days of lessons', () => {
  const s = initial()
  for (const e of deck.slice(0, 90))
    observe(s, makeTask('learn', 0), { word: e.word, skill: 'recall' }, 1, '', false, at)
  plan(s, deck, at + day)
  complete(
    s,
    s.tasks.find((t) => t.field === 'talk')!,
  )
  finish(s, deck, at + day * 6)
  const batches = s.tasks.filter((t) => t.field === 'review')
  assert.equal(batches.length, 2)
  assert.equal(new Set(batches.flatMap((t) => t.items.map(itemKey))).size, 48)
  assert.ok(total(s) <= 100)
})
test('a long interrupted history stays portable and respects its ceiling', () => {
  const s = initial()
  for (let i = 0; i < 100; i++) {
    plan(s, deck, at + day * i)
    assert.ok(total(s) <= 100)
    const t = s.tasks[i % s.tasks.length]
    complete(s, t)
    finish(s, deck, at + day * i)
  }
  assert.equal(s.session, 101)
  stateSchema.parse(s)
})
test('when the same session reopens, due work can displace an untouched new batch', () => {
  const s = initial()
  observe(s, makeTask('learn', 0), { word: 'w450', skill: 'recall' }, 1, '', false, at)
  plan(s, deck, at)
  const old = s.tasks.find((q) => q.field === 'talk')!.id
  assert.equal(total(s), 100)
  plan(s, deck, at + day * 5)
  assert.equal(s.tasks.find((q) => q.field === 'talk')?.id, old)
  assert.equal(s.tasks.find((q) => q.field === 'review')?.items[0].word, 'w450')
  assert.ok(total(s) <= 100)
})
