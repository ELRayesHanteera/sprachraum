import { z } from 'zod'
import type { Study } from '../model'
import { apply, difference, equivalent, type Parts } from './parts'
import { Conflict, reconcile } from './merge'

export type Upload = { operation: string; snapshot: Study; epoch: string; restore?: string }
export type Journal = {
  stamp: number
  device: string
  version: number
  epoch: string | null
  base: Study | null
  restore?: string
  pending?: Upload
}
export function emptyJournal(): Journal {
  return { stamp: 0, device: crypto.randomUUID(), version: 0, epoch: null, base: null }
}
export type Snapshot = { book: Study; journal: Journal }
export interface Local {
  load(): Promise<Snapshot>
  // Atomically compare both the local edit revision and the journal stamp.
  commit(seen: Snapshot, journal: Journal, book?: Study, recovery?: Study): Promise<boolean>
}
export type Write = { expected: number; device: string; operation: string; epoch: string; parts: Parts }
export interface Remote {
  pull(since: number): Promise<unknown>
  push(write: Write): Promise<unknown>
}
const version = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const response = z
  .object({ version, epoch: z.uuid().nullable(), parts: z.record(z.string(), z.unknown()) })
  .strict()
export type Choice = { seen: Snapshot; remote: Study; version: number; epoch: string }
export type Result =
  { status: 'synced'; revision: number } | { status: 'busy' } | { status: 'conflict'; choice: Choice }

export async function sync(local: Local, remote: Remote): Promise<Result> {
  // Bound contention. A busy result is retried later, including on the next launch.
  for (let i = 0; i < 10; i++) {
    const seen = await local.load()
    const { book, journal: j } = seen
    if (j.pending) {
      // Persist intent before sending. Retry exactly that operation after a lost reply,
      // even if there are newer offline edits in the book.
      const p = j.pending
      const accepted = version.parse(
        await remote.push({
          expected: j.version,
          device: j.device,
          operation: p.operation,
          epoch: p.epoch,
          parts: difference(j.base, p.snapshot),
        }),
      )
      if (accepted && accepted !== j.version + 1) throw Error('Unexpected sync receipt')
      const next = { ...j, pending: undefined }
      if (accepted) {
        next.base = p.snapshot
        next.epoch = p.epoch
        next.version = accepted
        if (j.restore === p.restore) next.restore = undefined
      }
      await local.commit(seen, next)
      continue
    }
    const reply = response.parse(await remote.pull(j.version))
    if (
      reply.version < j.version ||
      !!reply.version !== !!reply.epoch ||
      (reply.version === j.version && (reply.epoch !== j.epoch || Object.keys(reply.parts).length))
    )
      throw Error('Inconsistent remote history')
    let next = { ...j },
      merged = book
    if (reply.version > j.version && reply.epoch) {
      if (!Object.keys(reply.parts).length) throw Error('Empty update')
      const cloud = apply(j.base, reply.parts)
      try {
        merged = reconcile(j.base, book, cloud, !!j.restore, !!j.base && j.epoch !== reply.epoch)
      } catch (error) {
        if (!(error instanceof Conflict)) throw error
        return {
          status: 'conflict',
          choice: { seen, remote: cloud, epoch: reply.epoch, version: reply.version },
        }
      }
      next = { ...j, base: cloud, epoch: reply.epoch, version: reply.version }
    }
    const dirty = !next.base || !equivalent(next.base, merged)
    if (dirty) {
      next.pending = {
        operation: crypto.randomUUID(),
        snapshot: merged,
        restore: next.restore,
        epoch: next.restore || next.epoch || crypto.randomUUID(),
      }
    } else if (next.version === j.version && !j.restore) {
      return { status: 'synced', revision: book.revision }
    } else next.restore = undefined
    const update = equivalent(merged, book) ? undefined : merged
    if (!(await local.commit(seen, next, update))) continue
    if (!dirty) return { status: 'synced', revision: book.revision + Number(!!update) }
  }
  return { status: 'busy' }
}

// Always retain the other side on this device. If the book changed while the
// user was deciding, the transaction fails and the engine compares again.
export function choose(local: Local, c: Choice, keep: 'local' | 'cloud') {
  const useCloud = keep === 'cloud'
  return local.commit(
    c.seen,
    {
      ...c.seen.journal,
      base: c.remote,
      version: c.version,
      epoch: c.epoch,
      restore: useCloud ? undefined : crypto.randomUUID(),
      pending: undefined,
    },
    useCloud ? c.remote : undefined,
    useCloud ? c.seen.book : c.remote,
  )
}
