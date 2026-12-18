import { useBook, Listen, Notes, useWork } from './context'
import { Steps } from './lessons'
import { topic } from './exchange'
import { due, complete } from './scheduler'
import { skillName, type Task, type Mark, type Lang } from './model'
import { Check } from 'lucide-react'

const probes = [
  [
    'Du bist mit jemandem verabredet, aber der Treffpunkt hat sich geändert. Erzähle, was passiert ist.',
    'Warum hast du dich nicht früher gemeldet?',
    'Die Führung beginnt heute eine halbe Stunde später, um halb vier. Wer schon eine Karte hat, wartet bitte am Brunnen statt vor dem Eingang.',
    'Wann und wo wartet die Gruppe?',
    '15:30 Uhr · am Brunnen',
    'Sollten Museen jeden Sonntag kostenlos sein?',
  ],
  [
    'Ein Freund bittet dich kurzfristig um einen Gefallen. Du hast keine Zeit.',
    'Wäre dir das für einen guten Freund nicht wichtig genug?',
    'Der Lesekreis am Freitag entfällt. Die Bücher können trotzdem bis acht Uhr an der Seitentür abgeholt werden.',
    'Was fällt aus? Was geht noch und bis wann?',
    'Lesekreis · Bücher bis 20 Uhr abholen',
    'Soll man überall ohne Bargeld bezahlen können?',
  ],
  [
    'In deiner Straße soll eine Werkstatt schließen. Welche Folgen hat das?',
    'Und wer bezahlt den Erhalt?',
    'Nach der Renovierung gibt es im Haus zwar einen Aufzug, Fahrräder müssen aber weiterhin draußen bleiben.',
    'Was ändert sich und was bleibt gleich?',
    'neuer Aufzug · Fahrräder draußen',
    'Mehr Platz für Fahrräder oder für Bäume?',
  ],
  [
    'Du organisierst einen Ausflug. Eine Person hat sich nicht an die Abmachung gehalten.',
    'Hättest du das verhindern können?',
    'Wegen der Baustelle fährt heute nur jede zweite Bahn bis zum See. Die übrigen enden am Rathaus.',
    'Welche Bahnen erreichen den See?',
    'jede zweite · sonst bis zum Rathaus',
    'Wie sollte eine Stadt ihre Besucherzahl begrenzen?',
  ],
  [
    'Eine gute Idee von dir wurde abgelehnt. Beschreibe deine Reaktion.',
    'Könnte die Kritik berechtigt sein?',
    'Nur wer sich bis Dienstag anmeldet, bekommt bei der Veranstaltung einen Platz am Tisch. Alle anderen können online mitreden.',
    'Welche Voraussetzung gibt es?',
    'Anmeldung bis Dienstag · sonst online',
    'Brauchen kleine Teams eine feste Leitung?',
  ],
  [
    'Eine wichtige Datei ist verschwunden. Erkläre einem Bekannten den Ablauf.',
    'Warum sollte ich deiner Lösung diesmal vertrauen?',
    'Wir können die ältere Fassung sofort wiederherstellen. Die Änderungen von heute Morgen gehen dabei allerdings verloren.',
    'Was wäre der Nachteil?',
    'Änderungen vom Morgen fehlen',
    'Lohnt sich ein Tag pro Woche ohne digitale Medien?',
  ],
  [
    'Erzähle von einer unerwarteten Begegnung unterwegs.',
    'Was hätte die andere Person darüber gesagt?',
    'Die Ausstellung war ursprünglich nur bis Mai geplant. Da so viele Schulklassen kommen möchten, bleibt sie noch sechs Wochen länger geöffnet.',
    'Wie lange und warum?',
    'sechs Wochen länger · Nachfrage der Schulen',
    'Sollen Kinder früher selbst entscheiden, was sie lernen?',
  ],
  [
    'Du empfiehlst jemandem einen Kurs, den du selbst schwierig fandest.',
    'Warum hast du dann überhaupt weitergemacht?',
    'Für Fortgeschrittene ist der neue Kurs kostenlos, sofern sie einen Abend lang bei der Betreuung der Anfänger helfen.',
    'Wer muss unter welcher Bedingung nichts bezahlen?',
    'Fortgeschrittene · einen Abend helfen',
    'Sollten alle ein praktisches Handwerk lernen?',
  ],
]
const metrics = (t: Lang) => [
  t('Spontaneous speech', 'Spontanes Sprechen'),
  t('Recovery and interaction', 'Umschreiben und Interaktion'),
  t('First-listen comprehension', 'Hörverstehen beim ersten Hören'),
  t('Vocabulary and grammar', 'Wortschatz und Grammatik'),
  t('Written argument', 'Schriftliche Argumentation'),
]
export function Exam({ task: q }: { task: Task }) {
  const { t, go } = useBook(),
    { change } = useWork(q)
  const [story, follow, clip, question, answer, debate] = probes[q.index % probes.length]
  const all = metrics(t)
  const stage = Math.min(3, q.checks.length)
  const instructions = [
    t(
      'Speak for 90 seconds without a script. Give one concrete example.',
      'Sprich 90 Sekunden frei. Nenne ein konkretes Beispiel.',
    ),
    t(
      'Answer the objection aloud, then ask a question of your own.',
      'Antworte mündlich auf den Einwand und stelle eine eigene Frage.',
    ),
    t(
      'Play once without text. Answer aloud, then check the details.',
      'Einmal ohne Text hören, mündlich antworten und die Details prüfen.',
    ),
    t(
      'Write 100–150 words. Defend both sides and recommend a solution.',
      'Schreibe 100–150 Wörter. Begründe beide Seiten und empfehle eine Lösung.',
    ),
  ]
  const ready = q.checks.length === 4 && all.every((_, i) => Number(q.results[i]) >= 1)
  return (
    <>
      <div className="panel stack">
        <div className="kicker">
          {t('Independent sample', 'Freie Aufgabe')} · {stage + 1}/4
        </div>
        <p>{instructions[stage]}</p>
        <div className="cue" lang="de">
          {[story, follow, question, debate][stage]} {stage === 2 && <Listen text={clip} />}
        </div>
        {stage === 2 && (
          <details>
            <summary>{t('Check after listening', 'Nach dem Hören prüfen')}</summary>
            <p>{clip}</p>
            <strong>{answer}</strong>
          </details>
        )}
        {stage === 3 && <Notes task={q} />}
        <Steps
          task={q}
          steps={instructions
            .slice(0, stage + 1)
            .map(
              (_, i) =>
                [
                  t('Story told', 'Geschichte erzählt'),
                  t('Follow-up answered', 'Nachfrage beantwortet'),
                  t('Listening checked', 'Hörübung geprüft'),
                  t('Argument written', 'Argument geschrieben'),
                ][i],
            )}
        />
      </div>
      {q.checks.length === 4 && (
        <div className="panel stack">
          <h2>{t('Rate this sample', 'Selbsteinschätzung')}</h2>
          <p>
            {t(
              '1 · blocked, 2 · needed help, 3 · independent with effort, 4 · natural and controlled. Compare your own samples over time. These are not certified CEFR levels.',
              '1 · blockiert, 2 · mit Hilfe, 3 · selbstständig mit Mühe, 4 · sicher und natürlich. Vergleiche deine Proben über längere Zeit. Kein Sprachzertifikat.',
            )}
          </p>
          {all.map((l, i) => (
            <label key={l} className="between">
              {l}
              <select
                style={{ width: 90 }}
                value={q.results[i] || ''}
                onChange={(ev) =>
                  change((task) => {
                    task.results = all.map((_, j) => (j === i ? ev.target.value : task.results[j] || ''))
                  })
                }
              >
                <option value="">—</option>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
          <div className="row">
            <button
              disabled={!ready}
              className="btn primary"
              onClick={() => {
                change((task, s) => {
                  s.assessments.push({
                    session: s.session,
                    at: Date.now(),
                    ratings: task.results.map(Number) as Mark[],
                    notes: task.notes.slice(0, 3000),
                  })
                  complete(s, task)
                })
                go('')
              }}
            >
              <Check size={17} />
              {t('Save sample', 'Probe speichern')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
export function Progress() {
  const { s, t, lex } = useBook(),
    obs = s.observations
  const active = new Set(
    obs
      .filter((o) => lex.get(o.word)?.rank && o.skill === 'speaking' && o.rating >= 3)
      .map((o) => o.word),
  )
  const seen = new Set(obs.filter((o) => lex.get(o.word)?.rank).map((o) => o.word))
  const words = new Map<string, Set<number>>()
  for (const o of obs)
    if (active.has(o.word) && o.skill === 'speaking' && o.rating >= 3) {
      if (!words.has(o.word)) words.set(o.word, new Set())
      words.get(o.word)!.add(o.session)
    }
  const last = new Map<string, number>()
  let delayed = 0,
    hits = 0
  for (const o of obs) {
    const k = o.skill + '|' + o.word,
      prior = last.get(k)
    if (prior !== undefined && o.at - prior >= 7 * 86400000) {
      delayed++
      if (o.rating > 1) hits++
    }
    last.set(k, o.at)
  }
  const repeated = [...words.values()].filter((xs) => xs.size >= 3).length
  return (
    <>
      <div className="panel stack">
        <h2>{t('Core vocabulary', 'Grundwortschatz')}</h2>
        {[
          [t('Practiced', 'Geübt'), seen.size],
          [t('Independent spoken uses', 'Selbstständig gesprochen'), active.size],
          [t('Spoken in 3+ sessions', 'In mindestens 3 Einheiten gesprochen'), repeated],
        ].map(([l, n]) => (
          <div key={l}>
            <div className="between">
              <span>{l}</span>
              <strong>{n} / 5,000</strong>
            </div>
            <progress max={5000} value={n} />
          </div>
        ))}
        <small>
          {t(
            'Speaking counts accepted voice reports rated 3 or 4. A single success is only one observation.',
            'Es zählen bestätigte mündliche Berichte mit 3 oder 4. Ein einzelner Erfolg ist nur eine Beobachtung.',
          )}
        </small>
      </div>
      <div className="panel stack">
        <h2>{t('Retrieval', 'Abruf')}</h2>
        <p>
          {due(s).length}{' '}
          {t('due skills in the background queue', 'fällige Lernziele in der Warteschlange')}
        </p>
        {[...new Set(obs.map((o) => o.skill))].map((k) => {
          const group = obs.filter((o) => o.skill === k)
          return (
            <div className="between" key={k}>
              <strong>{skillName(k, t)}</strong>
              <span>
                {group.filter((o) => o.rating > 1).length} / {group.length} {t('recalled', 'abgerufen')}
              </span>
            </div>
          )
        })}
        <div className="between">
          <span>{t('After 7+ days', 'Nach mindestens 7 Tagen')}</span>
          <b>{delayed ? hits + ' / ' + delayed : '—'}</b>
        </div>
        <small>
          {t(
            'Scores 2–4 count as recalled. Untested items stay ungraded.',
            '2–4 zählen als abgerufen. Ungeprüftes bleibt unbewertet.',
          )}
        </small>
      </div>
      <div className="panel stack">
        <h2>{t('Independent samples', 'Freie Proben')}</h2>
        {!s.assessments.length && (
          <p>
            {t(
              'Complete your baseline in Today. Compare yourself again after eight sessions.',
              'Beginne mit der ersten Probe unter Heute. Vergleiche dich nach acht Einheiten erneut.',
            )}
          </p>
        )}
        {s.assessments
          .slice()
          .reverse()
          .map((a, i) => (
            <details key={a.at} open={i === 0}>
              <summary>
                {t('Session', 'Einheit')} {a.session}
              </summary>
              {metrics(t).map((l, j) => (
                <div key={l} className="between">
                  {l}
                  <b>{a.ratings[j]} / 4</b>
                </div>
              ))}
              <p style={{ whiteSpace: 'pre-wrap' }}>{a.notes}</p>
            </details>
          ))}
      </div>
      <div className="panel stack">
        <h2>{t('Conversation journal', 'Gesprächstagebuch')}</h2>
        <p>
          {s.conversations.length} {t('reports', 'Berichte')} ·{' '}
          {s.conversations.reduce((n, c) => n + c.turns, 0)}{' '}
          {t('reported contributions', 'gemeldete Beiträge')}
        </p>
        {s.conversations
          .slice(-20)
          .reverse()
          .map((c, i) => (
            <details key={i}>
              <summary>{topic(c.index)}</summary>
              <small>
                {t('Session', 'Einheit')} {c.session} ·{' '}
                {c.mode === 'spoken' ? t('Voice', 'Mündlich') : t('Writing', 'Schriftlich')} · {c.turns}
              </small>
              <p>{c.summary}</p>
            </details>
          ))}
      </div>
      <div className="panel stack">
        <h2>{t('Session history', 'Verlauf')}</h2>
        {s.history.length === 0 && (
          <small>
            {t(
              'Close your first session to record it here.',
              'Beende die erste Einheit, um sie hier zu sehen.',
            )}
          </small>
        )}
        {s.history
          .slice()
          .reverse()
          .map((h) => (
            <details key={h.session}>
              <summary>
                {t('Session', 'Einheit')} {h.session} · {h.points} {t('points', 'Punkte')}
              </summary>
              <p>
                {h.work
                  .map(
                    (f) =>
                      ({
                        talk: t('Conversation', 'Gespräch'),
                        learn: t('Vocabulary', 'Wortschatz'),
                        review: t('Recall', 'Abruf'),
                        grammar: t('Grammar', 'Grammatik'),
                        repair: t('Corrections', 'Korrekturen'),
                        listen: t('Listening', 'Hören'),
                        read: t('Reading', 'Lesen'),
                        speak: t('Speaking', 'Sprechen'),
                        exam: t('Assessment', 'Probe'),
                      })[f],
                  )
                  .join(' · ')}
              </p>
              {h.notes}
            </details>
          ))}
      </div>
    </>
  )
}
