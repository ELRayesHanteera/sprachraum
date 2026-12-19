import type { SupabaseClient } from '@supabase/supabase-js'
import { accountKey, books, guest } from '../store'
import { choose, sync, type Choice } from './engine'
import { authKey, config, configured, configKey, connect, transport, Unauthorized } from './supabase'

export type Status =
  | 'local'
  | 'signedOut'
  | 'auth'
  | 'sending'
  | 'sent'
  | 'linkError'
  | 'pending'
  | 'offline'
  | 'working'
  | 'synced'
  | 'retry'
  | 'conflict'
export type View = {
  status: Status
  signed: boolean
  configured: boolean
  email?: string
  last?: number
  choice?: Choice
  recovery?: boolean
}
const switchKey = 'sprachraum:account-changed'
export class Controller {
  private options = configured()
  constructor(private open = connect) {}
  private api?: SupabaseClient
  private running = false
  private stopped = false
  private again = false
  private timer?: ReturnType<typeof setTimeout>
  private attempts = 0
  private listeners = new Set<() => void>()
  private state: View = { status: 'local', signed: false, configured: !!this.options }
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  view = () => this.state
  private update(change: Partial<View>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((fn) => fn())
  }
  private schedule(ms: number) {
    if (this.stopped || !this.state.signed) return
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.run(), ms)
  }
  private offline = () => {
    if (this.state.signed && !this.state.choice) this.update({ status: 'offline' })
  }
  private wake = () => {
    if (
      !this.state.signed &&
      this.api &&
      books.scope !== guest &&
      this.state.status === 'offline' &&
      navigator.onLine
    ) {
      void this.api.auth
        .getSession()
        .then(({ data: { session } }) => {
          if (session && this.options && accountKey(this.options.url, session.user.id) === books.scope) {
            this.update({ signed: true, email: session.user.email })
            this.schedule(30)
          } else this.update({ status: 'auth' })
        })
        .catch(() => this.update({ status: 'auth' }))
      return
    }
    if (!this.state.signed || this.state.choice) return
    this.attempts = 0
    this.schedule(30)
  }
  private visible = () => {
    if (!document.hidden) this.wake()
    else if (this.state.status === 'pending') this.schedule(0)
  }
  private switched = (ev: StorageEvent) => {
    if (ev.key === switchKey) location.reload()
  }
  start = () => {
    if (!this.options) return
    this.stopped = false
    this.update({ status: books.scope === guest ? 'signedOut' : 'pending' })
    window.addEventListener('online', this.wake)
    window.addEventListener('offline', this.offline)
    window.addEventListener('focus', this.wake)
    window.addEventListener('pageshow', this.wake)
    window.addEventListener('storage', this.switched)
    document.addEventListener('visibilitychange', this.visible)
    let unsubscribe: (() => void) | undefined
    void this.initialize()
      .then((stop) => {
        unsubscribe = stop
        if (this.stopped) stop?.()
      })
      .catch(() => this.update({ status: 'linkError' }))
    return () => {
      this.stopped = true
      unsubscribe?.()
      clearTimeout(this.timer)
      window.removeEventListener('online', this.wake)
      window.removeEventListener('offline', this.offline)
      window.removeEventListener('focus', this.wake)
      window.removeEventListener('pageshow', this.wake)
      window.removeEventListener('storage', this.switched)
      document.removeEventListener('visibilitychange', this.visible)
    }
  }
  configure = (url: string, key: string) => {
    const chosen = config(url.trim().replace(/\/$/, ''), key.trim())
    if (!chosen || this.options || !window.isSecureContext) return false
    localStorage.setItem(configKey, JSON.stringify(chosen))
    location.reload()
    return true
  }
  private async initialize() {
    if (!this.options) return
    if (!window.isSecureContext) throw Error('HTTPS required')
    const { url } = this.options
    const params = new URLSearchParams(location.search)
    const code = params.get('code')
    if (code || params.has('error')) history.replaceState(null, '', location.pathname + '#settings')
    const api = (this.api = await this.open(this.options))
    if (this.stopped) return
    // Only a link initiated in this browser has the verifier to complete PKCE.
    if (code) {
      const { data, error } = await api.auth.exchangeCodeForSession(code)
      if (error || !data.session) {
        this.update({ status: 'linkError' })
        return
      }
      const key = accountKey(url, data.session.user.id)
      if (books.scope !== guest && books.scope !== key) {
        await api.auth.signOut({ scope: 'local' })
        this.update({ status: 'auth' })
        return
      }
      await books.switchTo(key)
      localStorage.setItem(switchKey, crypto.randomUUID())
      history.replaceState(null, '', location.pathname + '#settings')
      location.reload()
      return
    }
    if (params.has('error')) this.update({ status: 'linkError' })
    if (books.scope === guest) return
    this.update({ recovery: !!(await books.recovery()) })
    const {
      data: { subscription },
    } = api.auth.onAuthStateChange((event, session) => {
      if (this.stopped) return
      if (session && accountKey(url, session.user.id) === books.scope) {
        this.update({ signed: true, email: session.user.email })
        this.wake()
      } else if (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
        clearTimeout(this.timer)
        this.update({ status: navigator.onLine ? 'auth' : 'offline', signed: false, email: undefined })
      }
    })
    return () => subscription.unsubscribe()
  }
  send = async (email: string) => {
    if (this.state.status === 'sending') return
    this.update({ status: 'sending' })
    try {
      if (!this.api) throw Error('No connection')
      const { error } = await this.api.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname },
      })
      if (error) throw error
      this.update({ status: 'sent' })
    } catch {
      this.update({ status: 'linkError' })
    }
  }
  signOut = async () => {
    this.stopped = true
    clearTimeout(this.timer)
    const key = this.options && authKey(this.options.url)
    try {
      if (navigator.onLine) await this.api?.auth.signOut({ scope: 'local' })
    } finally {
      // If offline, forget this browser's credentials even when Auth was unreachable.
      if (key)
        for (const suffix of ['', '-code-verifier', '-user']) localStorage.removeItem(key + suffix)
      await books.switchTo(guest)
      localStorage.setItem(switchKey, crypto.randomUUID())
      history.replaceState(null, '', location.pathname + '#settings')
      location.reload()
    }
  }
  saved = (restoring = false) => {
    if (this.stopped || !this.state.signed) return
    this.update({
      choice: undefined,
      status: navigator.onLine ? 'pending' : 'offline',
      ...(restoring ? { recovery: true } : {}),
    })
    if (this.running) this.again = true
    else this.schedule(document.hidden ? 0 : 650)
  }
  resolve = async (keep: 'local' | 'cloud') => {
    const c = this.state.choice
    if (!c || this.running) return
    try {
      const ok = await choose(books, c, keep)
      this.update({ choice: undefined, status: 'pending', recovery: ok || this.state.recovery })
      this.wake()
    } catch {
      this.update({ status: 'retry' })
    }
  }
  private async run() {
    if (this.running) {
      this.again = true
      return
    }
    if (!this.api || !this.options || !this.state.signed || this.stopped) return
    if (!navigator.onLine) {
      this.offline()
      return
    }
    this.running = true
    this.again = false
    if (this.state.status !== 'synced') this.update({ status: 'working' })
    try {
      const {
        data: { session },
        error,
      } = await this.api.auth.getSession()
      if (error) throw error
      if (!session || accountKey(this.options.url, session.user.id) !== books.scope)
        throw new Unauthorized()
      const result = await sync(books, transport(this.api, session.user.id))
      if (this.stopped || !this.state.signed) return
      this.attempts = 0
      if (result.status === 'conflict') {
        if (books.currentRevision?.() !== result.choice.seen.book.revision) this.again = true
        else this.update({ status: 'conflict', choice: result.choice })
      } else if (result.status === 'busy' || result.revision !== books.currentRevision?.()) {
        this.update({ status: 'pending' })
        this.schedule(1500)
      } else {
        this.update({ status: 'synced', last: Date.now(), choice: undefined })
        if (!document.hidden) this.schedule(30000)
      }
    } catch (error) {
      if (this.stopped) return
      if (error instanceof Unauthorized) this.update({ status: 'auth', signed: false })
      else if (this.state.signed) {
        this.update({ status: navigator.onLine ? 'retry' : 'offline' })
        const delay = Math.min(180000, 2000 * 2 ** Math.min(7, this.attempts++))
        this.schedule(delay + Math.random() * 750)
      }
    } finally {
      this.running = false
      if (this.again && !this.state.choice) this.schedule(350)
    }
  }
}
export const cloud = new Controller()
