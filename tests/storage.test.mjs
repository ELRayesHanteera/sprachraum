import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../src/model.ts'
import { read, restore, persist } from '../src/store.ts'
test('local storage restores exact progress, rejects stale writes and invalid backups', async () => {
  const study = initial()
  study.session = 5
  study.revision = 1
  await persist(study)
  const saved = await read()
  assert.deepEqual(study, saved)
  await assert.rejects(persist(study), /Conflict/)
  const file = (data) => new File([JSON.stringify(data)], 'backup.json')
  assert.deepEqual(await restore(file(study)), study)
  await assert.rejects(restore(file({ ...study, session: -1 })))
  assert.deepEqual(await read(), saved)
})
