import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { config } from './src/sync/supabase'

// All VITE_* values are public. Fail before bundling a mistyped project or a private key.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  const url = env.VITE_SUPABASE_URL,
    key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if ((url || key) && !config(url, key))
    throw Error('Expected a hosted Supabase URL and sb_publishable_ key')
  return { base: './', plugins: [react()] }
})
