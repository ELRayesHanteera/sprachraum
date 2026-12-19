import { createContext, useContext, useState, type ReactNode } from 'react'
import { ArrowLeft, Check, Copy, Volume2 } from 'lucide-react'
import type { Study, Entry, Lexicon, Edit, Lang, Task } from './model'
import { complete } from './scheduler'
export const Book = createContext<{
  s: Study
  edit: Edit
  entries: Entry[]
  lex: Lexicon
  t: Lang
  nav: Lang
  fail: string
  replace: (study: Study) => void
  go: (url: string) => void
}>(null!)
export const useBook = () => useContext(Book)
export function Back({ dest = '', children }: { dest?: string; children?: ReactNode }) {
  const { t, go } = useBook()
  return (
    <button className="back line" onClick={() => go(dest)}>
      <ArrowLeft size={17} />
      {children ?? t('Today', 'Heute')}
    </button>
  )
}
export function CopyText({ value, label }: { value: string; label: string }) {
  const { t } = useBook(),
    [status, set] = useState('')
  async function copy() {
    try {
      if (!navigator.clipboard) throw Error()
      await navigator.clipboard.writeText(value)
      set('ok')
    } catch {
      const a = document.createElement('textarea')
      a.value = value
      document.body.appendChild(a)
      a.select()
      try {
        set(document.execCommand('copy') ? 'ok' : 'manual')
      } catch {
        set('manual')
      }
      a.remove()
    }
    setTimeout(() => set(''), 2600)
  }
  return (
    <>
      <button className="btn primary" onClick={copy}>
        {status === 'ok' ? <Check size={17} /> : <Copy size={17} />}
        {status === 'ok' ? t('Copied', 'Kopiert') : label}
      </button>
      {status === 'manual' && (
        <small>{t('Open the text and copy it manually.', 'Öffne und kopiere den Text von Hand.')}</small>
      )}
    </>
  )
}
export function Listen({ text }: { text: string }) {
  const { t } = useBook(),
    [err, set] = useState(false)
  if (!('speechSynthesis' in window)) return null
  return (
    <>
      <button
        className="inlineSound"
        title={t('Read in German using the device voice', 'Mit der Gerätestimme vorlesen')}
        aria-label={t('Read aloud', 'Vorlesen')}
        onClick={() => {
          speechSynthesis.cancel()
          const u = new SpeechSynthesisUtterance(text)
          u.lang = 'de-DE'
          u.rate = 0.93
          const voices = speechSynthesis.getVoices()
          const german = voices.find((v) => v.lang.startsWith('de') && v.localService)
          if (german) u.voice = german
          u.onerror = (e) => {
            if (!['canceled', 'interrupted'].includes(e.error)) set(true)
          }
          speechSynthesis.speak(u)
        }}
      >
        <Volume2 size={18} />
      </button>
      {err && <small>{t('German voice unavailable.', 'Keine deutsche Stimme verfügbar.')}</small>}
    </>
  )
}
export function useWork(task: Task) {
  const { edit, go } = useBook()
  const change = (fn: (task: Task, draft: Study) => void) =>
    edit((d) => {
      const q = d.tasks.find((x) => x.id === task.id)
      if (q && !q.done) {
        fn(q, d)
        if (!q.done) d.resume = q.id
        else if (d.resume === q.id) delete d.resume
      }
    })
  const finish = () => {
    change((q, d) => complete(d, q))
    go('')
  }
  return { change, finish }
}
export function Notes({ task }: { task: Task }) {
  const { t } = useBook(),
    { change } = useWork(task)
  return (
    <label className="block">
      {t('Private notes', 'Private Notizen')}
      <textarea
        value={task.notes}
        rows={4}
        maxLength={15000}
        placeholder={t(
          'Write here or answer aloud. Your draft saves automatically.',
          'Schreib hier oder antworte mündlich. Dein Entwurf wird automatisch gespeichert.',
        )}
        onChange={(e) => change((q) => (q.notes = e.target.value))}
      />
    </label>
  )
}
