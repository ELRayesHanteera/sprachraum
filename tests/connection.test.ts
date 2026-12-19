import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { books, accountKey } from '../src/store'
import { Controller } from '../src/sync/controller'
import { config, configKey } from '../src/sync/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = 'https://abcdefghijklmnopqrst.supabase.co'
const key = 'sb_publishable_00000000000000000000000'
test('Only the expected hosted project and publishable key format can be saved', () => {
  assert.deepEqual(config(url, key), { url, key })
  for (const input of [url + '.other.invalid', url.replace('https', 'http'), url + '/foo'])
    assert.equal(config(input, key), undefined)
  for (const secret of ['sb_secret_0000000000000000000', 'service_role', 'jwt'])
    assert.equal(config(url, secret), undefined)
})

test('A returning offline user automatically pushes on reconnect and pulls on focus. Sign-in cannot create a user.', async () => {
  const events = new EventTarget()
  const store = new Map([[configKey, JSON.stringify({ url, key })]])
  Object.assign(globalThis, {
    window: Object.assign(events, { isSecureContext: true }),
    location: { origin: 'https://example.github.io', pathname: '/sprachraum/', search: '' },
    document: Object.assign(new EventTarget(), { hidden: false }),
  })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => store.get(k) },
  })
  Object.defineProperty(navigator, 'onLine', { configurable: true, writable: true, value: false })
  const user = { id: crypto.randomUUID(), email: 'example@example.com' }
  let session: { user: typeof user } | null = null
  let emailRequest: unknown
  let version = 0,
    epoch: string | null = null,
    calls = 0
  let parts: Record<string, any> = {}
  const api = {
    auth: {
      signInWithOtp: async (req: unknown) => {
        emailRequest = req
        return { error: null }
      },
      onAuthStateChange: (cb: Function) => {
        cb('INITIAL_SESSION', session)
        return { data: { subscription: { unsubscribe() {} } } }
      },
      getSession: async () => ({ data: { session } }),
    },
    rpc: async (name: string, params: Record<string, any>) => {
      calls++
      assert.equal(params.p_owner, user.id)
      if (name === 'sprachraum_push') {
        assert.equal(params.p_expected, version)
        parts = structuredClone(params.p_parts)
        epoch = params.p_epoch
        return { status: 200, data: ++version }
      }
      assert.equal(name, 'sprachraum_pull')
      return {
        status: 200,
        data: { version, epoch, parts: params.p_since === version ? {} : structuredClone(parts) },
      }
    },
  } as unknown as SupabaseClient
  const open = async () => api
  const guest = new Controller(open)
  const stop = guest.start()
  await wait(1)
  await guest.send(user.email)
  assert.deepEqual(emailRequest, {
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: 'https://example.github.io/sprachraum/' },
  })
  stop?.()
  let current = await books.read()
  current.revision++
  await books.save(current)
  await books.switchTo(accountKey(url, user.id))
  current = await books.read()
  books.currentRevision = () => current.revision
  books.onAdopt = (next) => {
    current = next
  }
  session = { user }
  const app = new Controller(open)
  const close = app.start()
  async function until(condition: () => boolean) {
    for (let i = 0; i < 150; i++) {
      if (condition()) return
      await wait(15)
    }
    assert.fail('Timed out in ' + app.view().status)
  }
  try {
    await until(() => app.view().status === 'offline')
    current.settings.night = true
    current.revision++
    await books.save(current)
    app.saved()
    assert.equal(calls, 0)
    Object.assign(navigator, { onLine: true })
    events.dispatchEvent(new Event('online'))
    await until(() => app.view().status === 'synced')
    assert.equal(version, 1)
    assert.equal(parts.book.settings.night, true)
    version++
    parts.book.settings.language = 'de'
    events.dispatchEvent(new Event('focus'))
    await until(() => current.settings.language === 'de')
    assert.equal((await books.load()).book.settings.language, 'de')
    assert.equal(version, 2)
  } finally {
    close?.()
  }
})
