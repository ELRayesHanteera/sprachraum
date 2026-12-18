import { createRoot } from 'react-dom/client'
import { App } from './room'
import { read, persist } from './store'
import type { Entry } from './model'
import { deck } from './phrases'
import { plan } from './scheduler'
import './book.css'
import './components.css'
import './room.css'
const root = createRoot(document.getElementById('root')!)
root.render(
  <main>
    <h2>Sprachraum</h2>
    <progress aria-label="Loading" />
  </main>,
)
async function boot() {
  const [response, s] = await Promise.all([fetch('./data/lexicon.json'), read()])
  if (!response.ok) throw Error('Word list unavailable')
  const core: Entry[] = await response.json()
  if (core.length !== 5000) throw Error('Incomplete word list')
  const ids = s.tasks.map((q) => q.id).join(',')
  plan(s, deck(core, s))
  if (s.revision && ids !== s.tasks.map((q) => q.id).join(',')) {
    s.revision++
    await persist(s)
  }
  root.render(<App start={s} core={core} />)
}
boot().catch(() =>
  root.render(
    <main>
      <h2>Sprachraum</h2>
      <p>
        Could not open the local book. Reconnect and check that browser storage is enabled. Your saved
        data has not been cleared.
      </p>
      <button className="btn" onClick={() => location.reload()}>
        Retry
      </button>
    </main>,
  ),
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
