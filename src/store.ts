import { openDB } from 'idb'
import { initial, stateSchema, type Study } from './model'
import { emptyJournal, type Local, type Journal, type Snapshot } from './sync/engine'

const activeKey = 'active'
export const guest = 'local'
export const accountKey = (project: string, id: string) => 'user:' + project + ':' + id

// The original v1 "local" key remains the guest book. An account owns its book,
// retry journal and recovery copy in the same store/transaction. Never look up
// the active account again to decide where an already-open tab should write.
export class Books implements Local {
  private key = guest
  get scope() {
    return this.key
  }
  onAdopt?: (book: Study) => void
  currentRevision?: () => number
  onWrite?: () => void
  // A tab that only watched an update should not write it back as a new edit.
  async refresh() {
    if (!this.currentRevision || this.currentRevision() < 0) return
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readonly')
      const [owner, saved] = await Promise.all([tx.store.get(activeKey), tx.store.get(this.key)])
      if ((owner ?? guest) !== this.key) return
      const revision = this.currentRevision?.()
      if (revision !== undefined && revision >= 0 && saved?.revision > revision)
        this.onAdopt?.(stateSchema.parse(saved))
    } finally {
      conn.close()
    }
  }
  constructor(private name = 'sprachraum') {}
  private db() {
    return openDB(this.name, 1, {
      upgrade(db) {
        db.createObjectStore('book')
      },
    })
  }
  async read() {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readonly')
      this.key = (await tx.store.get(activeKey)) ?? guest
      const saved = await tx.store.get(this.key)
      return saved ? stateSchema.parse(saved) : initial()
    } finally {
      conn.close()
    }
  }
  // Only after a successful, explicitly requested login on this browser.
  async switchTo(key: string) {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readwrite')
      const store = tx.store
      if (((await store.get(activeKey)) ?? guest) !== this.key) throw Error('Account changed')
      if (key !== guest && this.key === guest && !(await store.get(key))) {
        const prior = await store.get(guest)
        if (prior) {
          await store.put(stateSchema.parse(prior), key)
          await store.delete(guest)
        }
      }
      await store.put(key, activeKey)
      await tx.done
    } finally {
      conn.close()
    }
  }
  async save(next: Study, restoring = false) {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readwrite')
      const store = tx.store
      const [owner, old] = await Promise.all([store.get(activeKey), store.get(this.key)])
      if ((owner ?? guest) !== this.key || (old?.revision ?? 0) !== next.revision - 1)
        throw Error('Conflict')
      if (restoring && this.key !== guest) {
        const j: Journal = (await store.get(this.key + ':sync')) ?? emptyJournal()
        await store.put({ ...j, stamp: j.stamp + 1, restore: crypto.randomUUID() }, this.key + ':sync')
        if (old) await store.put(old, this.key + ':recovery')
      }
      await store.put(next, this.key)
      await tx.done
    } finally {
      conn.close()
    }
  }
  async load(): Promise<Snapshot> {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readonly')
      const [owner, saved, memo] = await Promise.all(
        [activeKey, this.key, this.key + ':sync'].map((key) => tx.store.get(key)),
      )
      if (this.key === guest || owner !== this.key || !saved) throw Error('Account unavailable')
      return { book: stateSchema.parse(saved), journal: memo ?? emptyJournal() }
    } finally {
      conn.close()
    }
  }
  async commit(seen: Snapshot, journal: Journal, book?: Study, recovery?: Study) {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readwrite')
      const store = tx.store
      const [owner, old, prior] = await Promise.all(
        [activeKey, this.key, this.key + ':sync'].map((key) => store.get(key)),
      )
      if (this.key === guest || owner !== this.key) throw Error('Account changed')
      if (
        old?.revision !== seen.book.revision ||
        (prior?.stamp ?? 0) !== seen.journal.stamp ||
        (this.currentRevision && this.currentRevision() !== old.revision)
      )
        return false
      const updated = book ? { ...book, revision: old.revision + 1 } : undefined
      // Queue all writes before yielding. A keystroke in the next event sees the
      // adopted revision and will serialize behind this IndexedDB transaction.
      const writes = [store.put({ ...journal, stamp: seen.journal.stamp + 1 }, this.key + ':sync')]
      if (recovery) writes.push(store.put(recovery, this.key + ':recovery'))
      if (updated) {
        writes.push(store.put(updated, this.key))
        this.onAdopt?.(updated)
      }
      try {
        await Promise.all([...writes, tx.done])
      } catch (error) {
        if (updated && this.currentRevision?.() === updated.revision) this.onAdopt?.(seen.book)
        throw error
      }
      if (updated) this.onWrite?.()
      return true
    } finally {
      conn.close()
    }
  }
  async recovery(): Promise<Study | undefined> {
    const conn = await this.db()
    try {
      const tx = conn.transaction('book', 'readonly')
      if ((await tx.store.get(activeKey)) !== this.key) return
      const copy = await tx.store.get(this.key + ':recovery')
      if (copy) return stateSchema.parse(copy)
    } finally {
      conn.close()
    }
  }
}
export const books = new Books()
export const read = () => books.read()
export const persist = (next: Study, restoring = false) => books.save(next, restoring)
export function backup(s: Study) {
  const link = document.createElement('a')
  link.download = 'sprachraum-backup-' + s.session + '-' + Date.now() + '.json'
  link.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
export async function restore(file: File) {
  if (file.size > 80 * 1024 * 1024) throw Error('Large file')
  return stateSchema.parse(JSON.parse(await file.text()))
}
