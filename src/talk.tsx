import { useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { useBook, CopyText, useWork, Notes } from './context'
import { skillName, type Task } from './model'
import { accept, parseReport, prompt, topic, modeName, type Report } from './exchange'

function Preview({ data, task, back }: { data: Report; task: Task; back: () => void }) {
  const { t, lex, go } = useBook(),
    { change } = useWork(task)
  const [r, set] = useState(data)
  const unknown = data.observations.filter(
    (o) => !lex.has(o.word) || (o.skill === 'article' && !lex.get(o.word)?.article),
  ).length
  const [checked, C] = useState(false)
  function omit(key: 'corrections' | 'observations' | 'expressions', i: number) {
    set({ ...r, [key]: r[key].filter((_, j) => j !== i) })
  }
  const drop = (key: 'corrections' | 'observations' | 'expressions', i: number) => (
    <button className="back" onClick={() => omit(key, i)}>
      {t('Discard', 'Verwerfen')}
    </button>
  )
  return (
    <div className="panel stack">
      <h2>{t('Review before saving', 'Vor dem Speichern prüfen')}</h2>
      <p>{r.summary}</p>
      <small>
        {r.turns} {t('reported contributions', 'gemeldete Beiträge')} ·{' '}
        {t('Remove guesses or transcript mistakes.', 'Entferne Vermutungen und Transkriptfehler.')}
      </small>
      {unknown > 0 && (
        <div className="note">
          {t(
            'Unmatched words or invalid article targets will be skipped.',
            'Unbekannte Wörter und unpassende Artikelaufgaben werden übersprungen.',
          )}
        </div>
      )}
      {r.observations.map((o, i) => (
        <div key={i} className="snippet">
          <div className="between">
            <strong>
              {o.word} · {skillName(o.skill, t)}
            </strong>
            {drop('observations', i)}
          </div>
          <p>„{o.evidence}“</p>
          {lex.has(o.word) && !(o.skill === 'article' && !lex.get(o.word)?.article) ? (
            <select
              value={o.rating}
              aria-label={o.word}
              onChange={(e) =>
                set({
                  ...r,
                  observations: r.observations.map((a, j) =>
                    i === j ? { ...a, rating: Number(e.target.value) as typeof o.rating } : a,
                  ),
                })
              }
            >
              {[
                t('Missed', 'Vergessen'),
                t('Hard', 'Schwer'),
                t('Good', 'Gut'),
                t('Easy', 'Leicht'),
              ].map((l, j) => (
                <option key={l} value={j + 1}>
                  {j + 1} · {l}
                </option>
              ))}
            </select>
          ) : (
            <small>{t('Skipped', 'Übersprungen')}</small>
          )}
        </div>
      ))}
      {r.corrections.map((c, i) => (
        <div key={i} className="snippet">
          <div className="between">
            <del>{c.observed}</del>
            {drop('corrections', i)}
          </div>
          <strong>{c.correction}</strong>
          <p>{c.why}</p>
        </div>
      ))}
      {r.expressions.map((o, i) => (
        <div key={i} className="snippet">
          <div className="between">
            <strong>{o.word}</strong>
            {drop('expressions', i)}
          </div>
          {o.gloss} · {o.example}
        </div>
      ))}
      <label className="line">
        <input type="checkbox" checked={checked} onChange={(e) => C(e.target.checked)} />
        {t('I checked the report.', 'Ich habe den Bericht geprüft.')}
      </label>
      <div className="row">
        <button
          className="btn primary"
          disabled={!checked}
          onClick={() => {
            change((q, d) => accept(d, q, r, lex))
            go('')
          }}
        >
          <Check size={18} />
          {t('Save and complete', 'Speichern und abschließen')}
        </button>
        <button className="btn" onClick={back}>
          {t('Back', 'Zurück')}
        </button>
      </div>
    </div>
  )
}
export function Talk({ task }: { task: Task }) {
  const { s, t, lex } = useBook(),
    { change, finish } = useWork(task)
  const [raw, R] = useState(''),
    [preview, P] = useState<Report>(),
    [error, E] = useState('')
  const text = prompt(s, task, lex)
  function validate() {
    try {
      P(parseReport(raw, task, s))
      E('')
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      E(
        msg === 'session'
          ? t(
              'The session ID or mode differs. Use the prompt for this task.',
              'Sitzungsnummer oder Modus stimmt nicht. Nutze die Anweisung dieser Aufgabe.',
            )
          : msg === 'skill'
            ? t(
                'Check for repeated skills or spoken ratings on a written task.',
                'Prüfe doppelte Bewertungen und den Modus.',
              )
            : t(
                'Invalid report. Ask the AI to reformat its last report using the exact original JSON and no extra fields.',
                'Ungültiger Bericht. Bitte die KI, das ursprüngliche JSON ohne Zusatzfelder zu verwenden.',
              ),
      )
    }
  }
  return (
    <>
      <div className="panel stack">
        <div className="kicker">{modeName(task.index)}</div>
        <h2 lang="de">{topic(task.index)}</h2>
        <p>
          {t(
            'Aim for 15 substantial replies. Speak freely and ask your own questions. Request feedback only at the end.',
            'Versuche, 15 ausführliche Beiträge zu formulieren. Stelle selbst Fragen und bitte erst am Ende um Rückmeldung.',
          )}
        </p>
        <div className="row">
          {(['spoken', 'written'] as const).map((m) => (
            <button
              key={m}
              className={'btn ' + (m === task.mode ? 'primary' : '')}
              disabled={!!preview || !!raw}
              onClick={() => change((q) => (q.mode = m))}
            >
              {m === 'spoken' ? t('Voice', 'Mündlich') : t('Writing', 'Schriftlich')}
            </button>
          ))}
        </div>
        {task.mode === 'written' && (
          <div className="note">
            {t(
              'After writing, close the chat. Give a 90-second spoken summary and answer one new objection aloud.',
              'Danach den Chat schließen. Fasse alles in 90 Sekunden mündlich zusammen und antworte auf einen neuen Einwand.',
            )}
          </div>
        )}
        <h3>1 · {t('Take this to any AI', 'In eine KI deiner Wahl kopieren')}</h3>
        <small>
          {t(
            'Includes review targets and up to three recent corrected sentences. Check for personal details before sharing.',
            'Enthält Lernziele und bis zu drei korrigierte Sätze. Prüfe persönliche Angaben vor dem Teilen.',
          )}
        </small>
        <div className="row">
          <CopyText value={text} label={t('Copy prompt', 'Anweisung kopieren')} />
        </div>
        <details>
          <summary>{t('View prompt · reveals targets', 'Anweisung mit Lernzielen ansehen')}</summary>
          <textarea readOnly rows={10} value={text} />
        </details>
        <h3>2 · {t('Finish the conversation', 'Gespräch abschließen')}</h3>
        <p>
          {t(
            'Say “Auswertung” for feedback. Try the improvements in a new sentence, then say “Export”. Paste the JSON below.',
            'Sag „Auswertung“ für Feedback. Probiere die Korrekturen in einem neuen Satz aus. Sag „Export“ und füge das JSON unten ein.',
          )}
        </p>
      </div>
      {preview ? (
        <Preview task={task} data={preview} back={() => P(undefined)} />
      ) : (
        <div className="panel stack">
          <h3>3 · {t('Import report', 'Bericht importieren')}</h3>
          <textarea
            aria-label="JSON"
            spellCheck={false}
            rows={5}
            value={raw}
            maxLength={160000}
            onChange={(e) => R(e.target.value)}
            placeholder='{"version": 1, …}'
          />
          {error && (
            <div role="alert" className="note">
              {error}
            </div>
          )}
          <div className="row">
            <button className="btn primary" disabled={!raw.trim()} onClick={validate}>
              {t('Check report', 'Bericht prüfen')} <ChevronRight size={16} />
            </button>
          </div>
          <details>
            <summary>{t('Practiced without a report?', 'Ohne Bericht geübt?')}</summary>
            <Notes task={task} />
            <button className="btn" onClick={finish}>
              {t('Complete without ratings', 'Ohne Bewertung abschließen')}
            </button>
          </details>
        </div>
      )}
    </>
  )
}
export function Errors() {
  const { s, edit, t } = useBook()
  const [all, A] = useState(false),
    list = s.errors.filter((e) => all || !e.archived)
  return (
    <>
      <p>
        {t(
          'Accepted corrections return as short speaking tasks. Archive anything that no longer needs practice.',
          'Bestätigte Korrekturen kommen als kurze Sprechübungen zurück. Archiviere erledigte Einträge.',
        )}
      </p>
      <label className="line">
        <input type="checkbox" checked={all} onChange={() => A(!all)} />
        {t('Include archived', 'Archiv anzeigen')}
      </label>
      {!list.length && (
        <div className="note">
          {t(
            'Your first accepted correction will appear here.',
            'Hier erscheint deine erste bestätigte Korrektur.',
          )}
        </div>
      )}
      {list
        .slice()
        .reverse()
        .map((e) => (
          <section key={e.id} className="panel">
            <small>
              {t('Session', 'Einheit')} {e.session}
            </small>
            <p>
              <del>{e.observed}</del>
            </p>
            <h3>{e.correction}</h3>
            <p>{e.why}</p>
            <button
              className="btn"
              onClick={() =>
                edit((d) => {
                  d.errors.find((x) => x.id === e.id)!.archived = !e.archived
                  if (!e.archived)
                    for (const q of d.tasks.filter((q) => !q.done && q.field === 'repair')) {
                      q.items = q.items.filter((it, i) => i < q.step || it.word !== e.id)
                      if (q.items.length === q.step) d.tasks = d.tasks.filter((t) => t.id !== q.id)
                    }
                })
              }
            >
              {e.archived ? t('Restore', 'Wiederherstellen') : t('Archive', 'Archivieren')}
            </button>
          </section>
        ))}
    </>
  )
}
