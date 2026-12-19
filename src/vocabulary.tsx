import { useState } from 'react'
import { BookOpen, Plus, Search, ArrowRight, ExternalLink } from 'lucide-react'
import { Listen, useBook, useWork } from './context'
import { frames } from './phrases'
import { skillName, clean, itemKey, type Entry, type Mark, type Task } from './model'
import { observe, complete } from './scheduler'

function Add({ close }: { close: () => void }) {
  const { edit, lex, t } = useBook()
  const [word, W] = useState(''),
    [gloss, G] = useState(''),
    [example, E] = useState('')
  const dup = lex.has(word.trim())
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!word.trim() || !gloss.trim() || dup) return
        edit((d) => {
          d.personal.push({ word: word.trim(), example: example.trim(), gloss: gloss.trim() })
        })
        close()
      }}
    >
      <label>
        {t('German word or construction', 'Wort oder Wendung')}
        <input required maxLength={160} value={word} onChange={(e) => W(e.target.value)} />
      </label>
      {dup && <small>{t('Already in your collection.', 'Schon gespeichert.')}</small>}
      <label>
        {t('Meaning or cue', 'Bedeutung oder Hinweis')}
        <input required maxLength={500} value={gloss} onChange={(e) => G(e.target.value)} />
      </label>
      <label>
        {t('Your example', 'Dein Beispiel')}
        <input maxLength={500} value={example} onChange={(e) => E(e.target.value)} />
      </label>
      <div className="row">
        <button className="btn primary" disabled={dup}>
          {t('Add to practice', 'Zum Üben speichern')}
        </button>
        <button type="button" className="btn" onClick={close}>
          {t('Cancel', 'Abbrechen')}
        </button>
      </div>
    </form>
  )
}
const form = (e: Entry) => [e.article, e.word].filter(Boolean).join(' ')
const contextFor = (e: Entry) => frames.filter((f) => f.anchor === e.word)
export function Detail({ entry: e }: { entry: Entry }) {
  const { t, s } = useBook()
  const contexts = contextFor(e),
    history = s.observations.filter((o) => o.word === e.word)
  const stats = Array.from(new Set(history.map((o) => o.skill)))
  return (
    <section className="wordDetail" lang="de">
      <div className="kicker">
        {e.rank
          ? '#' + e.rank + ' · ' + e.pos
          : e.pos === 'phrase'
            ? t('Construction', 'Wendung')
            : t('Personal', 'Persönlich')}
      </div>
      <h2>
        {form(e)} <Listen text={form(e)} />
      </h2>
      <p lang="en">{e.gloss}</p>
      {e.forms.some(Boolean) && (
        <p className="muted">
          {e.pos === 'noun' ? 'Plural · ' : ''}
          {e.forms.filter(Boolean).join(' · ')}
        </p>
      )}
      {contexts.length > 0 && (
        <>
          <hr />
          <h3>{t('Useful constructions', 'Nützliche Wendungen')}</h3>
          {contexts.map((f) => (
            <div key={f.word} className="snippet">
              <strong>{f.word}</strong> <small lang="en">{f.gloss}</small>
              <div>
                {f.example} <Listen text={f.example} />
              </div>
            </div>
          ))}
        </>
      )}
      {e.examples.length > 0 && (
        <>
          <hr />
          <h3>{t('In context', 'Im Kontext')}</h3>
          {e.examples.map(([text, id, user], i) => (
            <div className="snippet" key={i}>
              {text} <Listen text={text} />
              {!id && e.rank > 0 && (
                <small className="credit">{t('Practice example', 'Übungsbeispiel')}</small>
              )}
              {id && (
                <a
                  className="credit"
                  href={'https://tatoeba.org/en/sentences/show/' + id}
                  target="_blank"
                  rel="noreferrer"
                >
                  Tatoeba · {user} ↗
                </a>
              )}
            </div>
          ))}
        </>
      )}
      {e.rank > 0 && (
        <a
          className="smallLink"
          target="_blank"
          rel="noreferrer"
          href={'https://en.wiktionary.org/wiki/' + encodeURIComponent(e.word) + '#German'}
        >
          Wiktionary <ExternalLink size={13} />
        </a>
      )}
      {stats.length > 0 && (
        <>
          <hr />
          <h3>{t('Retrieval history', 'Abrufverlauf')}</h3>
          {stats.map((skill) => {
            const a = history.filter((o) => o.skill === skill),
              due = s.memory[itemKey({ word: e.word, skill })]?.due
            return (
              <div className="between" key={skill}>
                <span>
                  {skillName(skill, t)} · {a.filter((o) => o.rating > 1).length}/{a.length}
                </span>
                <small>
                  {due ? t('Review ', 'Wiederholen ') + new Date(due).toLocaleDateString() : ''}
                </small>
              </div>
            )
          })}
        </>
      )}
    </section>
  )
}
export function Library({ initial = '' }: { initial?: string }) {
  const { s, entries, lex, go, t } = useBook()
  const [query, Q] = useState(''),
    [cat, C] = useState(initial),
    [limit, L] = useState(40),
    [word, W] = useState(''),
    [add, A] = useState(false)
  const search = clean(query)
  const list = entries.filter(
    (e) =>
      (!cat ||
        (cat === 'core' && e.rank) ||
        cat === e.pos ||
        (cat === 'learning' && s.memory['recall|' + e.word])) &&
      (!search || clean(form(e) + ' ' + e.gloss).includes(search)),
  )
  if (word && lex.has(word))
    return (
      <>
        <button className="back" onClick={() => W('')}>
          ← {t('Vocabulary', 'Wortschatz')}
        </button>
        <div className="panel">
          <Detail entry={lex.get(word)!} />
        </div>
        <button
          className="btn"
          onClick={() => {
            W('')
            go('words')
          }}
        >
          {t('Return to list', 'Zur Liste')}
        </button>
      </>
    )
  return (
    <>
      <div className="row filters">
        <label className="find">
          <Search size={18} />
          <input
            type="search"
            aria-label={t('Search', 'Suchen')}
            placeholder={t('Search German or English…', 'Deutsch oder Englisch suchen…')}
            value={query}
            onChange={(e) => {
              Q(e.target.value)
              L(40)
            }}
          />
        </label>
        <select
          aria-label={t('Collection', 'Sammlung')}
          value={cat}
          onChange={(e) => {
            C(e.target.value)
            L(40)
          }}
        >
          {Object.entries({
            '': t('All collections', 'Alle Sammlungen'),
            core: t('Core words', 'Grundwortschatz'),
            noun: t('Nouns', 'Nomen'),
            verb: t('Verbs', 'Verben'),
            adj: t('Adjectives', 'Adjektive'),
            phrase: t('Constructions', 'Wendungen'),
            personal: t('Personal', 'Persönlich'),
            learning: t('Practiced', 'Geübt'),
          }).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button className="btn" onClick={() => A(!add)}>
          <Plus size={17} />
          {t('New', 'Neu')}
        </button>
      </div>
      {add && (
        <Add
          close={() => {
            A(false)
            C('personal')
            Q('')
          }}
        />
      )}
      <p className="muted">
        {list.length.toLocaleString()} {t('entries', 'Einträge')} ·{' '}
        <a href="./data/SOURCES.md" target="_blank" rel="noreferrer">
          {t('Sources & licences', 'Quellen und Lizenzen')}
        </a>
      </p>
      <div className="sheet">
        {list.slice(0, limit).map((e) => (
          <button
            key={e.word}
            className="sheetrow"
            onClick={() => {
              W(e.word)
              window.scrollTo(0, 0)
            }}
          >
            <BookOpen size={19} />
            <span className="grow">
              <strong>{form(e)}</strong>
              <small>{e.gloss}</small>
            </span>
            <small>{e.rank ? '#' + e.rank : ''}</small>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
      {!list.length && (
        <p>
          {t(
            'No entries here yet. Try another search or add a phrase.',
            'Noch keine Einträge. Ändere die Suche oder füge eine Wendung hinzu.',
          )}
        </p>
      )}
      {list.length > limit && (
        <button className="btn" onClick={() => L(limit + 50)}>
          {t('Show more', 'Mehr anzeigen')}
        </button>
      )}
    </>
  )
}
export function Grade({ onRate }: { onRate: (n: Mark) => void }) {
  const { t } = useBook()
  return (
    <>
      <div className="kicker">
        {t('How did your first attempt go?', 'Wie lief dein erster Versuch?')}
      </div>
      <div className="grades">
        {[t('Missed', 'Vergessen'), t('Hard', 'Schwer'), t('Good', 'Gut'), t('Easy', 'Leicht')].map(
          (v, i) => (
            <button key={i} className="btn" onClick={() => onRate((i + 1) as Mark)}>
              {i + 1} · {v}
            </button>
          ),
        )}
      </div>
    </>
  )
}
export function Practice({ task }: { task: Task }) {
  const { s, t, lex, go } = useBook(),
    { change } = useWork(task)
  const { shown, guess, article } = task.attempt ?? { shown: false, guess: '', article: undefined }
  const draft = (next: NonNullable<Task['attempt']>) =>
    change((q) => {
      q.attempt = next
    })
  const item = task.items[task.step],
    e = lex.get(item?.word)
  const err = s.errors.find((x) => x.id === item?.word)
  const blank = (text: string, match: string) =>
    text.replace(/[\p{L}]+(?:-[\p{L}]+)*/gu, (v) =>
      v.toLowerCase() === match.toLowerCase() ? '_____' : v,
    )
  const exemplar = e?.examples[(s.memory[itemKey(item)]?.reps ?? 0) % e.examples.length]
  const revealArticle = item.skill === 'article',
    newWord = task.field === 'learn'
  const label = revealArticle
    ? t(
        'Say the article and plural. Use the noun in a new sentence.',
        'Nenne Artikel und Plural. Verwende das Nomen in einem neuen Satz.',
      )
    : err
      ? t(
          'Repair this sentence aloud. Keep the original meaning.',
          'Korrigiere diesen Satz mündlich. Behalte die Bedeutung bei.',
        )
      : item.skill === 'writing'
        ? t(
            'Write a fresh sentence using the missing expression.',
            'Schreib einen neuen Satz mit dem fehlenden Ausdruck.',
          )
        : t(
            'Say the missing German word or phrase, then use it in a sentence of your own.',
            'Sag das gesuchte Wort oder die Wendung und bilde damit einen eigenen Satz.',
          )
  function rate(rating: Mark) {
    const last = task.step + 1 >= task.items.length
    change((q, d) => {
      observe(d, q, item, rating, guess)
      if (article && !revealArticle) observe(d, q, { word: item.word, skill: 'article' }, article)
      delete q.attempt
      q.step++
      if (last) complete(d, q)
    })
    if (last) go('')
  }
  return (
    <div className="panel stack">
      <div className="between">
        <div className="kicker">
          {t('Attempt', 'Versuch')} {task.step + 1} / {task.items.length}
        </div>
        <small>{skillName(item.skill, t)}</small>
      </div>
      <p>{label}</p>
      <div className="cue">
        {err?.observed ?? (revealArticle ? '___ ' + item.word : (e?.gloss ?? item.word))}
        {!revealArticle && exemplar?.[3] && <p lang="de">{blank(exemplar[0], exemplar[3])}</p>}
      </div>
      {!shown ? (
        <>
          <input
            value={guess}
            maxLength={500}
            placeholder={t('Optional written attempt', 'Optionaler schriftlicher Versuch')}
            onChange={(ev) => draft({ guess: ev.target.value, shown: false })}
          />
          <div className="row">
            <button className="btn primary" onClick={() => draft({ guess, shown: true })}>
              {t('Check my answer', 'Antwort ansehen')} <ArrowRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          {guess && (
            <p>
              {t('You wrote', 'Dein Versuch')} · {guess}
            </p>
          )}
          {err ? (
            <div>
              <h3>{err.correction}</h3>
              <p>{err.why}</p>
            </div>
          ) : (
            e && <Detail entry={e} />
          )}
          <div className="note">
            {newWord
              ? t(
                  'Read once. Look away. Say a second, personal sentence, then change the tense.',
                  'Lies einmal. Schau weg. Sag einen zweiten, persönlichen Satz und ändere dann die Zeitform.',
                )
              : t(
                  'Say it again in a different context. Rate the first attempt only.',
                  'Sag es in einem anderen Zusammenhang. Bewerte nur den ersten Versuch.',
                )}
          </div>
          {e?.article && !revealArticle && (
            <label>
              {t('If you also recalled the article', 'Falls du auch den Artikel abgerufen hast')}
              <select
                value={article ?? 0}
                onChange={(ev) =>
                  draft(
                    ev.target.value === '0'
                      ? { guess, shown }
                      : { guess, shown, article: Number(ev.target.value) as Mark },
                  )
                }
              >
                {[
                  t('Untested', 'Ungeprüft'),
                  t('Missed', 'Vergessen'),
                  t('Hard', 'Schwer'),
                  t('Good', 'Gut'),
                  t('Easy', 'Leicht'),
                ].map((l, i) => (
                  <option value={i} key={i}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Grade onRate={rate} />
        </>
      )}
    </div>
  )
}
