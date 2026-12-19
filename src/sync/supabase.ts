import type { SupabaseClient } from '@supabase/supabase-js'
import type { Remote } from './engine'

export type Config = { url: string; key: string }
export const configKey = 'sprachraum:project'
export function config(url?: string, key?: string): Config | undefined {
  if (
    !url ||
    !key ||
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[\w-]{16,}$/.test(key)
  )
    return
  return { url, key }
}
export function configured() {
  const url = import.meta.env?.VITE_SUPABASE_URL,
    key = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY
  if (url || key) return config(url, key)
  if (typeof window === 'undefined') return
  try {
    const saved = JSON.parse(localStorage.getItem(configKey) ?? '{}')
    return config(saved.url, saved.key)
  } catch {
    return
  }
}
export const authKey = (url: string) => 'sprachraum:auth:' + new URL(url).hostname
export async function connect({ url, key }: Config) {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(url, key, {
    auth: {
      storageKey: authKey(url),
      flowType: 'pkce',
      detectSessionInUrl: false,
      persistSession: true,
      autoRefreshToken: true,
    },
    global: {
      fetch: (input, init) => {
        const timeout = AbortSignal.timeout(20000)
        const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout
        return fetch(input, { ...init, signal, referrerPolicy: 'no-referrer' })
      },
    },
  })
}
export class Unauthorized extends Error {}
export function transport(api: SupabaseClient, owner: string): Remote {
  const rpc = async (name: string, params: Record<string, unknown>) => {
    const { data, error, status } = await api.rpc('sprachraum_' + name, { p_owner: owner, ...params })
    if (status === 401 || status === 403) throw new Unauthorized()
    if (error) throw Error('Database unavailable')
    return data
  }
  return {
    pull: (since) => rpc('pull', { p_since: since }),
    push: (w) =>
      rpc('push', {
        p_expected: w.expected,
        p_device: w.device,
        p_operation: w.operation,
        p_epoch: w.epoch,
        p_parts: w.parts,
      }),
  }
}
