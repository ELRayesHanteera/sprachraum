import { useState } from 'react'
import { ArrowUpRight, Check, ChevronRight } from 'lucide-react'
import { grammar, readings, media, clock } from './curriculum'
import { topic } from './exchange'
import { useBook, useWork, Listen, Notes } from './context'
import type { Task } from './model'
import { observe, complete } from './scheduler'
import { Grade } from './vocabulary'

export function Steps({ task, steps }: { task: Task; steps: string[] }) {
  const { change } = useWork(task)
  return (
    <div>
      {steps.map((text, i) => (
        <label key={i} className="step">
          <input
            type="checkbox"
            checked={task.checks.includes(i)}
            onChange={() =>
              change(
                (q) =>
                  (q.checks = q.checks.includes(i) ? q.checks.filter((x) => x !== i) : [...q.checks, i]),
              )
            }
          />
          <span>{text}</span>
        </label>
      ))}
    </div>
  )
}
export function Grammar({ index }: { index: number }) {
  const { t } = useBook(),
    g = grammar[index % grammar.length]
  return (
    <>
      <h2>{t(g.name, g.title)}</h2>
      <div className="cue" lang="de">
        {g.cue}
      </div>
      <p>
        {t(
          'Build a complete sentence aloud before opening the model.',
          'Bilde einen vollständigen Satz, bevor du die Lösung öffnest.',
        )}
      </p>
      <details>
        <summary>{t('Compare one possible answer', 'Eine mögliche Lösung ansehen')}</summary>
        <h3 lang="de">
          {g.answer} <Listen text={g.answer} />
        </h3>
        <p>{t(g.en, g.de)}</p>
      </details>
      <p lang="de">{topic(index + 7 + Math.floor(index / grammar.length))}</p>
    </>
  )
}
export function Media({ index }: { index: number }) {
  const { t } = useBook(),
    m = media[index % media.length]
  return (
    <>
      <h2>{m.name}</h2>
      <p>
        {t('Passage', 'Abschnitt')} · {clock(m.start)} – {clock(m.end)}
      </p>
      <div className="row">
        <a className="btn primary" href={m.url} target="_blank" rel="noreferrer">
          {t('Open source', 'Quelle öffnen')} <ArrowUpRight size={17} />
        </a>
      </div>
      <div className="cue" lang="de">
        {m.question}
      </div>
      <details>
        <summary>{t('Offline or unavailable?', 'Offline oder nicht verfügbar?')}</summary>
        <p>
          {t(
            'Use the device voice three times with the same listening steps. Summarize the passage and answer the question below.',
            'Nutze die Gerätestimme dreimal mit denselben Hörschritten. Fasse den Text zusammen und beantworte die Frage.',
          )}
        </p>
        <Listen text={readings[(index + 6) % readings.length].text} />
        <p>{readings[(index + 6) % readings.length].question}</p>
        <details>
          <summary>Transkript</summary>
          {readings[(index + 6) % readings.length].text}
        </details>
      </details>
    </>
  )
}
export function ResourceList({ type }: { type: 'grammar' | 'listen' }) {
  const { s, t } = useBook(),
    [idx, I] = useState(-1)
  const list = type === 'grammar' ? grammar : media
  return (
    <>
      <p className="muted">
        {t(
          'Explore freely here. Complete assigned practice in Today.',
          'Hier kannst du stöbern. Geplante Aufgaben findest du unter Heute.',
        )}
      </p>
      {idx >= 0 && (
        <div className="panel stack">
          {type === 'grammar' ? <Grammar index={idx} /> : <Media index={idx} />}
        </div>
      )}
      <div className="sheet">
        {list.map((m, i) => (
          <button
            className="sheetrow"
            key={i}
            onClick={() => {
              I(i)
              window.scrollTo(0, 0)
            }}
          >
            <small>{String(i + 1).padStart(2, '0')}</small>
            <span className="grow">{'title' in m ? t(m.name, m.title) : m.name}</span>
            {i === s.cursors[type] % list.length && (
              <span className="kicker">{t('Next', 'Weiter')}</span>
            )}
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  )
}
export function Lesson({ task: q }: { task: Task }) {
  const { t, go } = useBook(),
    { finish, change } = useWork(q)
  const i = q.index,
    f = q.field,
    r = readings[i % readings.length],
    speaker = i % 3
  const readingRound = Math.floor(i / readings.length) % 3
  const mediaRound = Math.floor(i / media.length) % 3
  const steps =
    f === 'grammar'
      ? [
          t('Form the sentence, then check the model.', 'Bilde den Satz und prüfe ihn am Beispiel.'),
          t(
            'Create three variants with different people or times.',
            'Bilde drei Varianten mit anderen Personen oder Zeiten.',
          ),
          t(
            'Make three more, including a question and a negative.',
            'Bilde drei weitere Sätze, darunter eine Frage und eine Verneinung.',
          ),
          t(
            'Use the structure in three replies about the new topic.',
            'Nutze die Struktur in drei Antworten zum neuen Thema.',
          ),
        ]
      : f === 'listen'
        ? [
            t(
              'Listen once with the text hidden. Say the main idea.',
              'Höre einmal ohne Text. Nenne die Hauptidee.',
            ),
            t(
              'Replay once. Check German captions or a transcript where available. Identify two missed expressions.',
              'Höre erneut, falls vorhanden mit deutschem Text. Markiere zwei überhörte Wendungen.',
            ),
            t(
              'Repeat two short lines in rhythm, three times each.',
              'Sprich zwei kurze Sätze je dreimal im Rhythmus nach.',
            ),
            t(
              'Listen once more without text. Answer the question aloud for one minute.',
              'Höre nochmals ohne Text. Antworte eine Minute lang mündlich.',
            ),
          ]
        : f === 'speak'
          ? [
              [
                t('Tell the story for four minutes.', 'Erzähle vier Minuten lang.'),
                t(
                  'Retell in three minutes with fewer pauses.',
                  'Erzähle in drei Minuten noch einmal mit weniger Pausen.',
                ),
                t(
                  'Give a two-minute version. End with a question.',
                  'Fasse dich in zwei Minuten kurz und stelle zum Schluss eine Frage.',
                ),
              ],
              [
                t(
                  'Answer each of the five questions below with one short clause.',
                  'Antworte auf die fünf Fragen jeweils mit einem kurzen Satz.',
                ),
                t(
                  'Go around again and add a reason to each answer.',
                  'Wiederhole die Runde mit einer Begründung zu jeder Antwort.',
                ),
                t(
                  'Reverse your position twice and defend it.',
                  'Wechsle zweimal die Position und verteidige sie.',
                ),
              ],
              [
                t(
                  'Describe three objects associated with the scene without naming them.',
                  'Umschreibe drei Gegenstände aus der Szene, ohne sie zu nennen.',
                ),
                t(
                  'Explain a missing word using purpose, shape and a comparison.',
                  'Erkläre ein fehlendes Wort mit Zweck, Form und Vergleich.',
                ),
                t(
                  'Tell the story again using the simplest language you can.',
                  'Erzähle die Geschichte in möglichst einfacher Sprache.',
                ),
              ],
            ][speaker]
          : [
              t(
                'Read once. Look away and summarize in three sentences.',
                'Lies einmal und fasse den Text aus dem Gedächtnis in drei Sätzen zusammen.',
              ),
              t(
                'Write 90–140 words with a reason, a counterpoint and an example.',
                'Schreibe 90–140 Wörter mit Begründung, Gegenargument und Beispiel.',
              ),
              t(
                'Hide your draft and explain it aloud in one minute.',
                'Verdecke den Entwurf und erkläre ihn mündlich in einer Minute.',
              ),
            ]
  const done = steps.every((_, j) => q.checks.includes(j))
  return (
    <div className="panel stack">
      {f === 'grammar' ? (
        <Grammar index={i} />
      ) : f === 'listen' ? (
        <Media index={i} />
      ) : f === 'speak' ? (
        <>
          <h2>
            {
              [
                t('Retell in 4, 3, 2', 'Erzählen in 4, 3, 2'),
                t('Rapid replies', 'Schnelle Antworten'),
                t('Talk around a gap', 'Umschreiben'),
              ][speaker]
            }
          </h2>
          <div className="cue">{topic(i + 13)}</div>
          {speaker === 1 && (
            <p lang="de">
              Was machst du zuerst? Warum gerade das? Was könnte schiefgehen? Wer könnte dir helfen? Was
              würdest du beim nächsten Mal ändern?
            </p>
          )}
        </>
      ) : (
        <>
          <h2>
            {r.title} <Listen text={r.text} />
          </h2>
          <div className="prose" lang="de">
            {r.text}
          </div>
          <div className="cue">
            {
              [
                r.question,
                'Stell dir vor, dass sich jemand aus dem Text ein Jahr später bei dir meldet. Schreibe einen Brief, in dem du eine frühere Entscheidung in Frage stellst.',
                'Schreibe einen kurzen Zeitungsbeitrag über den Konflikt. Trenne Beobachtungen von Vermutungen und führe einen Einwand an.',
              ][readingRound]
            }
          </div>
        </>
      )}
      {f === 'listen' && mediaRound !== 0 && (
        <div className="note" lang="de">
          {mediaRound === 1
            ? 'Formuliere außerdem zwei kritische Rückfragen und beantworte sie aus Sicht einer anderen Person.'
            : 'Fasse die Passage in drei Sätzen zusammen, zuerst für Freunde und dann für ein formelles Publikum.'}
        </div>
      )}
      <Steps task={q} steps={steps} />
      <details open={f === 'read' || undefined}>
        <summary>
          {t('Draft and notes', 'Entwurf und Notizen')}{' '}
          {q.notes.trim() ? ' · ' + q.notes.trim().split(/\s+/).length : ''}
        </summary>
        <Notes task={q} />
      </details>
      {f === 'grammar' && done ? (
        <Grade
          onRate={(n) => {
            change((task, s) => {
              observe(s, task, task.items[0], n, task.notes)
              complete(s, task)
            })
            go('')
          }}
        />
      ) : (
        <div className="row">
          <button className="btn primary" disabled={!done} onClick={finish}>
            <Check size={17} />
            {t('Complete practice', 'Übung abschließen')}
          </button>
        </div>
      )}
    </div>
  )
}
