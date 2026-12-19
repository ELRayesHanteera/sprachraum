import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountKey, Books, guest } from '../src/store'
import { initial, type Study } from '../src/model'
import { makeTask, observe, complete, finish } from '../src/scheduler'
import { choose, sync, type Remote, type Write } from '../src/sync/engine'
import { apply, difference, equivalent } from '../src/sync/parts'
import { reconcile, Conflict } from '../src/sync/merge'

class Server implements Remote {
  version = 0
  epoch: string | null = null
  log: Write[] = []
  receipts = new Map<string, { id: string; version: number }>()
  loseAck = false
  async pull(since: number) {
    return {
      version: this.version,
      epoch: this.epoch,
      parts: JSON.parse(JSON.stringify(Object.assign({}, ...this.log.slice(since).map((x) => x.parts)))),
    }
  }
  async push(w: Write) {
    const receipt = this.receipts.get(w.device)
    if (receipt?.id === w.operation) return receipt.version
    if (this.version !== w.expected) return 0
    this.log.push(w)
    this.version++
    this.epoch = w.epoch
    this.receipts.set(w.device, { id: w.operation, version: this.version })
    if (this.loseAck) {
      this.loseAck = false
      throw Error('Reply lost')
    }
    return this.version
  }
}
const owner = accountKey('project', 'one')
async function client(name: string) {
  const db = new Books(name)
  const s = await db.read()
  s.revision++
  s.tasks = [
    makeTask('talk', 0),
    makeTask('learn', 0, [
      { word: 'das', skill: 'recall' },
      { word: 'gehen', skill: 'recall' },
    ]),
    makeTask('read', 0),
  ]
  await db.save(s)
  await db.switchTo(owner)
  await db.read()
  return db
}
async function edit(db: Books, mutate: (s: Study) => void, restoring = false) {
  const { book } = await db.load()
  mutate(book)
  book.revision++
  await db.save(book, restoring)
  return book
}
async function clean(db: Books, remote: Server) {
  assert.equal((await sync(db, remote)).status, 'synced')
  return (await db.load()).book
}
test('A legacy book migrates once. Device B resumes the same task, stored attempt and FSRS times. Edits transfer in both directions.', async () => {
  const remote = new Server(),
    a = await client('laptop'),
    b = await client('phone')
  const before = await edit(a, (s) => {
    const t = s.tasks[1]
    observe(s, t, t.items[0], 3, 'der Satz', false, 1712345678901)
    t.step++
    t.attempt = { guess: 'Ich gehe', shown: true, article: 2 }
    s.resume = t.id
  })
  await clean(a, remote)
  const after = await clean(b, remote)
  assert.ok(equivalent(before, after))
  assert.equal(remote.version, 1)
  await edit(b, (s) => {
    s.tasks[0].notes = 'eine Frage'
  })
  await clean(b, remote)
  assert.deepEqual(Object.keys(remote.log[1].parts), ['book'])
  const result = await clean(a, remote)
  assert.equal(result.tasks[0].notes, 'eine Frage')
  assert.equal(result.memory['recall|das'].last_review, 1712345678901)
  assert.equal(result.observations.length, 1)
  assert.equal(remote.version, 2)
})
test('An interrupted push is retried after re-opening IndexedDB, even with more offline work and another online device', async () => {
  const remote = new Server(),
    a = await client('retry'),
    b = await client('retry2')
  await clean(a, remote)
  await clean(b, remote)
  await edit(a, (s) => {
    s.tasks[0].notes = 'A'
  })
  remote.loseAck = true
  await assert.rejects(() => sync(a, remote), /Reply lost/)
  await edit(a, (s) => {
    s.tasks[0].notes += 'B'
  })
  await edit(b, (s) => {
    s.tasks[2].notes = 'C'
    complete(s, s.tasks[2])
  })
  await clean(b, remote)
  const reopen = new Books('retry')
  await reopen.read()
  const merged = await clean(reopen, remote)
  assert.equal(merged.tasks[0].notes, 'AB')
  assert.equal(merged.cursors.read, 1)
  assert.equal(merged.tasks[2].notes, 'C')
  assert.ok(equivalent(merged, await clean(b, remote)))
  assert.equal(remote.version, 4)
})
test('Racing devices use compare-and-swap, keep independent changes and do not silently choose between incompatible ratings', async () => {
  const remote = new Server(),
    a = await client('cas1'),
    b = await client('cas2')
  await clean(a, remote)
  await clean(b, remote)
  await edit(a, (s) => {
    s.settings.night = true
  })
  await edit(b, (s) => {
    s.tasks[2].notes = 'Krieg und Frieden'
  })
  const push = remote.push.bind(remote)
  let race = true
  remote.push = async (w) => {
    if (race) {
      race = false
      await clean(a, remote)
    }
    return push(w)
  }
  const merged = await clean(b, remote)
  assert.equal(merged.settings.night, true)
  assert.equal(merged.tasks[2].notes, 'Krieg und Frieden')
  await clean(a, remote)
  for (const db of [a, b])
    await edit(db, (s) => {
      const t = s.tasks[1]
      observe(s, t, t.items[0], db === a ? 2 : 4)
      t.step++
    })
  await clean(b, remote)
  const conflict = await sync(a, remote)
  assert.equal(conflict.status, 'conflict')
  await edit(a, (s) => {
    s.settings.language = 'de'
  })
  assert.equal(await choose(a, conflict.choice, 'cloud'), false)
  const newer = await sync(a, remote)
  assert.equal(newer.status, 'conflict')
  assert.equal(await choose(a, newer.choice, 'cloud'), true)
  assert.equal((await clean(a, remote)).observations[0].rating, 4)
  assert.equal((await a.recovery())?.observations[0].rating, 2)
})
test('Restore rotates generation and prunes pages. Clean devices follow, offline edits retain a recovery path.', async () => {
  const remote = new Server(),
    a = await client('restore1'),
    b = await client('restore2'),
    c = await client('restore3')
  await edit(a, (s) => {
    s.personal = Array.from({ length: 260 }, (_, i) => ({ word: 'W' + i, gloss: '', example: '' }))
    finish(s, [])
  })
  await clean(a, remote)
  await clean(b, remote)
  await clean(c, remote)
  const epoch = remote.epoch
  await edit(c, (s) => {
    s.tasks[2].notes = 'Offline'
  })
  await edit(
    a,
    (s) => {
      s.personal = []
    },
    true,
  )
  await clean(a, remote)
  assert.notEqual(remote.epoch, epoch)
  assert.equal(remote.log[1].parts['personal.2'], null)
  assert.equal((await clean(b, remote)).personal.length, 0)
  const conflict = await sync(c, remote)
  assert.equal(conflict.status, 'conflict')
  await choose(c, conflict.choice, 'local')
  assert.equal((await clean(c, remote)).personal.length, 260)
  assert.equal((await c.recovery())?.personal.length, 0)
  assert.equal((await clean(b, remote)).tasks[2].notes, 'Offline')
})
test('Sign-out isolates account journals, offline work and stale tabs', async () => {
  const a = await client('shared')
  const old = await edit(a, (s) => {
    s.tasks[0].notes = 'Private'
  })
  const other = new Books('shared')
  await other.read()
  await a.switchTo(guest)
  await assert.rejects(() => other.load())
  await assert.rejects(() => other.save({ ...old, revision: old.revision + 1 }))
  assert.deepEqual((await a.read()).tasks, [])
  await a.switchTo(accountKey('project', 'two'))
  assert.equal((await a.read()).revision, 0)
  await a.switchTo(guest)
  await a.read()
  await a.switchTo(owner)
  assert.equal((await a.read()).tasks[0].notes, 'Private')
})
test('Missing, malformed and re-ordered parts never reset the local record. Distinct established books require a choice.', async () => {
  const a = initial(),
    b = initial()
  a.personal.push({ word: 'Süden', gloss: 'south', example: '' })
  b.errors.push({ id: 'e', observed: 'a', correction: 'b', why: '', session: 1, archived: false })
  assert.throws(() => reconcile(null, a, b), Conflict)
  const parts = difference(null, a)
  assert.ok(equivalent(a, apply(null, parts)))
  assert.throws(() => apply(a, { book: null }))
  assert.throws(() => apply(a, { 'personal.3': [] }))
  assert.throws(() => apply(a, { book: {} }))
  const db = await client('lost-head')
  await clean(db, new Server())
  await assert.rejects(() => sync(db, new Server()), /history/)
  assert.equal((await db.load()).journal.version, 1)
})

test('Independent due batches generated on return never count as two review attempts', () => {
  const base = initial()
  base.tasks = [makeTask('read', 0)]
  const laptop = structuredClone(base),
    phone = structuredClone(base)
  for (const s of [laptop, phone])
    s.tasks.push(makeTask('review', 0, [{ word: 'gehen', skill: 'recall' }]))
  assert.deepEqual(reconcile(base, laptop, phone).tasks, phone.tasks)
  laptop.tasks[1].attempt = { guess: 'Ich gehe', shown: false }
  assert.deepEqual(reconcile(base, laptop, phone).tasks, laptop.tasks)
  phone.tasks[1].attempt = { guess: 'Er geht', shown: true }
  assert.throws(() => reconcile(base, laptop, phone), Conflict)
})

test('Watching tabs adopt a committed change without overwriting an in-flight edit or incrementing the revision', async () => {
  const a = await client('watch')
  const b = new Books('watch')
  let watching = await b.read()
  const old = watching.revision
  b.currentRevision = () => -1
  b.onAdopt = (next) => {
    watching = next
  }
  const saved = await edit(a, (s) => {
    s.settings.language = 'mixed'
  })
  await b.refresh()
  assert.equal(watching.revision, old)
  b.currentRevision = () => watching.revision
  await b.refresh()
  assert.deepEqual(watching, saved)
  assert.deepEqual((await b.load()).book, saved)
})
