import { openDB } from 'idb'
import { initial, stateSchema, type Study } from './model'

const db = () =>
  openDB('sprachraum', 1, {
    upgrade(db) {
      db.createObjectStore('book')
    },
  })
export async function read() {
  const conn = await db()
  try {
    const saved = await conn.get('book', 'local')
    return saved ? stateSchema.parse(saved) : initial()
  } finally {
    conn.close()
  }
}
// Serialize writes. A tab with an old revision may never overwrite a newer tab.
export async function persist(next: Study) {
  const conn = await db()
  try {
    const tx = conn.transaction('book', 'readwrite')
    const old = await tx.store.get('local')
    if ((old?.revision ?? 0) !== next.revision - 1) {
      await tx.done
      throw Error('Conflict')
    }
    await tx.store.put(next, 'local')
    await tx.done
  } finally {
    conn.close()
  }
}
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
