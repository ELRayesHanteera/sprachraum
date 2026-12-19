import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  BookMarked,
  BookOpen,
  Bookmark,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Feather,
  GraduationCap,
  Headphones,
  LibraryBig,
  Menu,
  MessagesSquare,
  Moon,
  PencilLine,
  RefreshCcw,
  Settings2,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react'
import { Back, Book, useBook } from './context'
import {
  earned,
  eligible,
  total,
  language,
  type Study,
  type Entry,
  type Field,
  type Task,
  type Edit,
} from './model'
import { finish } from './scheduler'
import { deck, expressions } from './phrases'
import { backup, books, persist } from './store'
import { cloud } from './sync/controller'
import { SyncStatus } from './sync/ui'
import { Library, Practice } from './vocabulary'
import { Errors, Talk } from './talk'
import { Lesson, ResourceList } from './lessons'
import { Settings } from './settings'
import { Progress, Exam } from './progress'
import { modeName } from './exchange'
import { grammar, media, readings } from './curriculum'

const pages = [
  ['', 'Today', 'Heute', Compass],
  ['words', 'Vocabulary', 'Wortschatz', BookOpen],
  ['grammar', 'Grammar', 'Grammatik', Feather],
  ['listen', 'Media library', 'Mediathek', Headphones],
  ['errors', 'Corrections', 'Fehlerbuch', BookMarked],
  ['progress', 'Progress', 'Fortschritt', TrendingUp],
  ['guide', 'How to study', 'Anleitung', CircleHelp],
  ['settings', 'Settings', 'Einstellungen', Settings2],
] as const
const config: Record<Field, readonly [string, string, typeof Compass, string, string]> = {
  exam: [
    'First assessment',
    'Erste Probe',
    GraduationCap,
    'Tell a story, respond to a surprise and check your listening and writing.',
    'Erzähle, reagiere spontan und prüfe dein Hörverstehen und Schreiben.',
  ],
  talk: [
    'Conversation',
    'Gespräch',
    MessagesSquare,
    'Take a conversation prompt to any AI. Bring back your feedback.',
    'Kopiere den Gesprächsauftrag in eine KI und bring dein Feedback zurück.',
  ],
  review: [
    'Recall practice',
    'Wiederholung',
    RefreshCcw,
    'Revisit words and expressions from earlier sessions.',
    'Rufe bekannte Wörter und Wendungen aktiv ab.',
  ],
  learn: [
    'New vocabulary',
    'Neue Wörter',
    LibraryBig,
    'Find the word, then make a sentence that feels like your own.',
    'Finde das Wort und bilde damit einen eigenen Satz.',
  ],
  grammar: [
    'Grammar in use',
    'Grammatik üben',
    Feather,
    'Build ten sentences from one structure.',
    'Baue zehn Sätze mit einer Struktur.',
  ],
  listen: [
    'Listening',
    'Hörverstehen',
    Headphones,
    'Listen three times, then respond without captions.',
    'Höre dreimal zu und antworte ohne Untertitel.',
  ],
  speak: [
    'Speaking',
    'Sprechen',
    AudioLines,
    'Give your thoughts a voice with short, unscripted exercises.',
    'Formuliere deine Gedanken spontan in kurzen Übungen.',
  ],
  repair: [
    'Correct and retry',
    'Korrigieren',
    PencilLine,
    'Rebuild sentences that gave you trouble.',
    'Übe schwierige Sätze noch einmal.',
  ],
  read: [
    'Read and respond',
    'Lesen und schreiben',
    BookOpen,
    'Read a short text, write a response and retell it aloud.',
    'Lies einen Text, schreib eine Antwort und erzähle sie mündlich nach.',
  ],
}
function useLabels() {
  const { t } = useBook()
  const title = (q: Task) =>
    q.field === 'exam' && q.index
      ? t('Progress check', 'Standortbestimmung')
      : t(config[q.field][0], config[q.field][1])
  function subtitle(q: Task) {
    if (q.field === 'learn' || q.field === 'review' || q.field === 'repair')
      return q.items.length - q.step + t(' prompts left', ' Aufgaben übrig')
    if (q.field === 'talk') return modeName(q.index) + ' · ' + t('15 replies', '15 Beiträge')
    if (q.field === 'grammar') {
      const g = grammar[q.index % grammar.length]
      return t(g.name, g.title)
    }
    if (q.field === 'listen') return media[q.index % media.length].name
    if (q.field === 'read') return readings[q.index % readings.length].title
    if (q.field === 'speak')
      return [
        t('Retell in 4, 3, 2', 'Erzählen in 4, 3, 2'),
        t('Rapid replies', 'Schnelle Antworten'),
        t('Explain without naming', 'Umschreiben'),
      ][q.index % 3]
    return t('Four short tasks', 'Vier kurze Aufgaben')
  }
  return { title, subtitle }
}
const number = (n: number) => String(n).padStart(2, '0')
function Today({ open }: { open: (t: Task) => void }) {
  const { s, t, edit, entries } = useBook(),
    { title, subtitle } = useLabels()
  const upcoming = s.tasks.filter((q) => !q.done)
  const resume = upcoming.find((q) => q.id === s.resume)
  const first = upcoming[0],
    ready = eligible(s)
  const [confirm, C] = useState(false)
  return (
    <>
      <section className="hero">
        <div className="heroArt" />
        <div className="heroText">
          <div className="kicker">
            <Bookmark size={15} fill="currentColor" />
            {first
              ? t('Up next', 'Als Nächstes') + ' · ' + first.points + ' ' + t('pts', 'Pkt.')
              : t('Complete', 'Geschafft')}
          </div>
          <h2>{first ? title(first) : t('Well done', 'Gut gemacht')}</h2>
          <p>
            {first
              ? t(config[first.field][3], config[first.field][4])
              : t(
                  'Your work is saved. Begin a new session whenever you are ready.',
                  'Alles gespeichert. Starte die nächste Einheit, wenn du bereit bist.',
                )}
          </p>
          {first ? (
            <button className="btn primary" onClick={() => open(first)}>
              {first.step || first.checks.length || first.notes || first.attempt
                ? t('Continue', 'Weiter')
                : t('Start practice', 'Übung starten')}
              <ArrowRight size={18} />
            </button>
          ) : (
            <button className="btn primary" onClick={() => C(true)}>
              {t('Finish session', 'Einheit beenden')} <Check size={18} />
            </button>
          )}
        </div>
      </section>
      {resume && resume !== first && (
        <button className="btn resume" onClick={() => open(resume)}>
          <Bookmark size={16} />
          {t('Continue', 'Weiter')} · {title(resume)} <ArrowRight size={16} />
        </button>
      )}
      <div className="between titleRow">
        <h2>{t('Your study plan', 'Dein Lernplan')}</h2>
        <small>
          {s.tasks.length - upcoming.length} / {s.tasks.length} {t('complete', 'erledigt')}
        </small>
      </div>
      <div className="sheet">
        {s.tasks.map((q) => {
          const I = config[q.field][2]
          return (
            <button
              key={q.id}
              className={'sheetrow work ' + q.field + (q.done ? ' completed' : '')}
              disabled={q.done}
              onClick={() => open(q)}
            >
              <span className="stamp">{q.done ? <Check size={21} /> : <I size={21} />}</span>
              <span className="grow">
                <strong>{title(q)}</strong>
                <small>{q.done ? t('Completed', 'Erledigt') : subtitle(q)}</small>
              </span>
              <span className="points">
                {q.points} {t('pts', 'Pkt.')}
              </span>
              <ChevronRight size={17} />
            </button>
          )
        })}
      </div>
      <div className="between row">
        <small>
          {total(s)} / 100{' '}
          {t('points planned · Stop whenever you need to.', 'Punkte geplant · Pausiere jederzeit.')}
        </small>
        <button className="btn" disabled={!ready} onClick={() => C(true)}>
          {t('Finish session', 'Einheit beenden')}
          <ArrowRight size={15} />
        </button>
      </div>
      {confirm && (
        <div className="veil">
          <section role="dialog" aria-modal="true" className="panel stack">
            <h2>{t('Close this session?', 'Einheit abschließen?')}</h2>
            <p>
              {t(
                'Close the app to pause without advancing. Finishing records completed work and carries unfinished practice forward within the 100-point limit.',
                'Schließe die App zum Pausieren. Beim Beenden wird erledigte Arbeit verbucht. Offene Aufgaben bleiben innerhalb des Limits von 100 Punkten.',
              )}
            </p>
            <div className="row">
              <button
                className="btn primary"
                onClick={() => {
                  edit((d) =>
                    finish(
                      d,
                      deck(
                        entries.filter((e) => e.rank > 0),
                        d,
                      ),
                    ),
                  )
                  C(false)
                  window.scrollTo(0, 0)
                }}
              >
                {t('Finish and advance', 'Abschließen und weiter')}
              </button>
              <button className="btn" onClick={() => C(false)}>
                {t('Stay here', 'Hier bleiben')}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
function Guide() {
  const { t } = useBook()
  const sections = [
    [
      t('One visit at a time', 'Eine Einheit nach der anderen'),
      t(
        'Pick any task in Today. The first assessment gives you a baseline. Close the app to pause. Finish a session when you want a fresh allocation. Nothing advances just because a day passed.',
        'Wähle unter Heute eine Aufgabe. Die erste Probe liefert den Ausgangspunkt. Schließe die App zum Pausieren. Beende die Einheit für eine neue Auswahl. Ein Tageswechsel löst nichts aus.',
      ),
    ],
    [
      t('Produce before checking', 'Zuerst selbst formulieren'),
      t(
        'Say one short thought in German. Give a reason, then add a detail. If a word is missing, describe its use. Rate only your first attempt. 1 means missed, 2 hard but correct, 3 manageable, 4 effortless. New items can start at 1.',
        'Sag einen kurzen Gedanken auf Deutsch. Ergänze Grund und Detail. Umschreibe fehlende Wörter. Bewerte nur den ersten Versuch. 1 bedeutet vergessen, 2 schwer, aber richtig, 3 gut, 4 mühelos. Neue Wörter dürfen bei 1 beginnen.',
      ),
    ],
    [
      t('Talk to any AI', 'Mit einer KI sprechen'),
      t(
        'Open Conversation, select voice or writing, copy the whole prompt and paste it into a fresh chat. Ask for Auswertung and then Export. Review the JSON here. Leave out uncertain observations. The app schedules accepted observations.',
        'Öffne Gespräch, wähle den Modus und kopiere die ganze Anweisung in einen neuen Chat. Bitte um Auswertung und dann um Export. Prüfe das JSON hier. Entferne unsichere Beobachtungen. Die App plant bestätigte Lernziele ein.',
      ),
    ],
    [
      t('Your private copy', 'Deine lokale Kopie'),
      t(
        'Your browser saves each step offline. Sign in under Settings on each device for automatic sync. Export a backup before clearing browser data. External links need internet.',
        'Jeder Schritt wird offline gespeichert. Melde dich auf jedem Gerät unter Einstellungen für den automatischen Abgleich an. Erstelle vor dem Löschen der Browserdaten eine Sicherung. Externe Links brauchen Internet.',
      ),
    ],
  ]
  return (
    <>
      {sections.map(([title, p]) => (
        <div className="panel" key={title}>
          <h3>{title}</h3>
          <p>{p}</p>
        </div>
      ))}
    </>
  )
}
function Workspace({ q }: { q: Task }) {
  return q.field === 'talk' ? (
    <Talk task={q} />
  ) : q.field === 'exam' ? (
    <Exam task={q} />
  ) : ['learn', 'review', 'repair'].includes(q.field) ? (
    <Practice task={q} />
  ) : (
    <Lesson task={q} />
  )
}

function Body() {
  const { s, go, t, nav, edit, fail } = useBook(),
    { title } = useLabels()
  const [page, Page] = useState(location.hash.slice(1)),
    [drawer, D] = useState(false)
  useEffect(() => {
    const move = () => {
      Page(location.hash.slice(1))
      D(false)
      window.scrollTo(0, 0)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') D(false)
    }
    window.addEventListener('hashchange', move)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('hashchange', move)
      window.removeEventListener('keydown', esc)
    }
  }, [])
  const task = s.tasks.find((q) => !q.done && 'task/' + q.id === page)
  const [key, en, de] = pages.find((p) => p[0] === page) ?? pages[0]
  const brand = (
    <div className="brand">
      <img src="./book.svg" alt="" />
      Sprachraum
    </div>
  )
  const menu = (start: number, end: number) =>
    pages.slice(start, end).map(([url, a, b, I]) => (
      <button
        key={url}
        className={'navlink ' + (key === url ? 'selected' : '')}
        onClick={() => {
          D(false)
          go(url)
        }}
      >
        <I size={20} />
        {nav(a, b)}
      </button>
    ))
  const score = earned(s)
  return (
    <>
      <div className="mobile between">
        <button aria-label={t('Menu', 'Menü')} onClick={() => D(true)}>
          <Menu />
        </button>
        {brand}
        <button aria-label={t('Guide', 'Anleitung')} onClick={() => go('guide')}>
          <CircleHelp size={21} />
        </button>
      </div>
      {drawer && (
        <button aria-label={t('Close', 'Schließen')} className="drawerShade" onClick={() => D(false)} />
      )}
      <aside className={'spine ' + (drawer ? 'open' : '')}>
        {brand}
        <nav>
          <div className="kicker">{nav('Study', 'Lernen')}</div>
          {menu(0, 4)}
          <div className="kicker">{nav('Journal', 'Lerntagebuch')}</div>
          {menu(4, 6)}
        </nav>
        <footer>{menu(6, 8)}</footer>
        {drawer && (
          <button className="close" aria-label={t('Close', 'Schließen')} onClick={() => D(false)}>
            <X size={18} />
          </button>
        )}
      </aside>
      <div className="wrap">
        <main>
          <SyncStatus />
          {fail && (
            <div className="note" role="alert">
              {fail}{' '}
              <button className="btn" onClick={() => backup(s)}>
                {t('Export current copy', 'Kopie exportieren')}
              </button>
            </div>
          )}
          {task && <Back />}
          <div className="between heading">
            <div>
              <div className="kicker">
                <span className="sprig">✦</span>
                {nav('Session', 'Einheit')} {number(s.session)}
              </div>
              <h1>{task ? title(task) : nav(en, de)}</h1>
            </div>
            <div className="line">
              {!task && !key && (
                <div className="meter">
                  <div className="between">
                    <span>{t('Workload', 'Pensum')}</span>
                    <b>{score} / 100</b>
                  </div>
                  <progress max={100} value={score} />
                </div>
              )}
              <button
                className="icon"
                aria-label={t('Toggle theme', 'Farbschema wechseln')}
                onClick={() => edit((d) => (d.settings.night = !d.settings.night))}
              >
                {s.settings.night ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
          </div>
          {task ? (
            <Workspace key={task.id} q={task} />
          ) : key === 'words' ? (
            <Library />
          ) : key === 'errors' ? (
            <Errors />
          ) : key === 'settings' ? (
            <Settings />
          ) : key === 'progress' ? (
            <Progress />
          ) : key === 'grammar' || key === 'listen' ? (
            <ResourceList key={key} type={key} />
          ) : key === 'guide' ? (
            <Guide />
          ) : (
            <Today
              open={(q) => {
                if (s.resume !== q.id)
                  edit((d) => {
                    d.resume = q.id
                  })
                go('task/' + q.id)
              }}
            />
          )}
        </main>
      </div>
    </>
  )
}
export function App({ start, core }: { start: Study; core: Entry[] }) {
  const [s, S] = useState(start),
    current = useRef(start),
    [fail, F] = useState('')
  const { t, nav, effective } = language(s)
  const queue = useRef(Promise.resolve()),
    failed = useRef(false),
    persisted = useRef(start.revision)
  const replace = (next: Study, restoring = true) => {
    next.revision = current.current.revision + 1
    current.current = next
    S(next)
    queue.current = queue.current
      .then(async () => {
        if (!failed.current) {
          await persist(next, restoring)
          persisted.current = next.revision
          books.onWrite?.()
          cloud.saved(restoring)
        }
      })
      .catch(() => {
        failed.current = true
        F(
          t(
            'Save stopped. Another tab may have updated the book or storage may be full. Export this copy and reload before continuing.',
            'Speicherung angehalten. Anderer Tab oder Speicher voll. Kopie exportieren und neu laden.',
          ),
        )
      })
  }
  const edit: Edit = (mutate) => {
    const d = structuredClone(current.current)
    mutate(d)
    replace(d, false)
  }
  const go = (url: string) => {
    location.hash = url
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    document.documentElement.dataset.theme = s.settings.night ? 'night' : 'day'
    document.documentElement.lang = effective === 'de' ? 'de' : 'en'
  }, [s.settings.night, effective])
  useEffect(() => {
    books.currentRevision = () =>
      failed.current || current.current.revision !== persisted.current ? -1 : current.current.revision
    const channel = window.BroadcastChannel
      ? new window.BroadcastChannel('sprachraum:changes')
      : undefined
    const refresh = () => {
      void books.refresh().catch(() => {})
    }
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    books.onWrite = () => channel?.postMessage('saved')
    books.onAdopt = (next) => {
      persisted.current = next.revision
      current.current = next
      S(next)
    }
    if (!start.revision) replace({ ...start }, false)
    const stop = cloud.start()
    return () => {
      stop?.()
      channel?.close()
      window.removeEventListener('focus', refresh)
      books.onWrite = undefined
      books.onAdopt = undefined
      books.currentRevision = undefined
    }
  }, [])
  const entries = [
    ...core,
    ...expressions,
    ...s.personal.map((p) => ({
      word: p.word,
      gloss: p.gloss,
      article: '',
      forms: [],
      pos: 'personal',
      rank: 0,
      examples: p.example ? [[p.example]] : [],
    })),
  ]
  const lex = new Map(entries.map((e) => [e.word, e]))
  return (
    <Book.Provider value={{ s, edit, replace, fail, go, t, nav, lex, entries }}>
      <Body />
    </Book.Provider>
  )
}
