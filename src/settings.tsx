import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { useBook } from './context'
import { backup, restore } from './store'
import type { Study } from './model'
export function Settings() {
  const { t, s, edit, replace, lex } = useBook()
  const [tmp, P] = useState<Study>(),
    [message, M] = useState('')
  return (
    <>
      <div className="panel stack">
        <h2>{t('Study room', 'Lernzimmer')}</h2>
        <label>
          {t('Interface language', 'Oberflächensprache')}
          <select
            value={s.settings.language}
            onChange={(e) =>
              edit((d) => {
                d.settings.language = e.target.value as Study['settings']['language']
              })
            }
          >
            <option value="auto">{t('Gradual transition', 'Schrittweise Umstellung')}</option>
            <option value="en">English</option>
            <option value="mixed">Deutsch + English</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
        <small>
          {t(
            'Automatic mode uses English first, German navigation from session 6, and German instructions from session 25. Dictionary meanings stay in English.',
            'Automatisch beginnt auf Englisch. Ab Einheit 6 ist die Navigation deutsch und ab Einheit 25 sind es auch die Aufgaben. Wortbedeutungen bleiben englisch.',
          )}
        </small>
        <label className="line">
          <input
            type="checkbox"
            checked={s.settings.night}
            onChange={() => edit((d) => (d.settings.night = !d.settings.night))}
          />
          {t('Night theme', 'Nachtmodus')}
        </label>
      </div>
      <div className="panel stack">
        <h2>{t('Local progress', 'Lokaler Fortschritt')}</h2>
        <p>
          {t(
            'This browser and site address hold your progress. Before switching devices or clearing browser data, save a backup. Move that file privately and restore it on the other device. A restore replaces the entire book.',
            'Dein Fortschritt gehört zu diesem Browser und dieser Adresse. Sichere ihn vor dem Gerätewechsel oder Löschen der Browserdaten. Übertrage die Datei privat. Die Wiederherstellung ersetzt das ganze Lernbuch.',
          )}
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => backup(s)}>
            <Download size={17} />
            {t('Export backup', 'Sicherung erstellen')}
          </button>
          <label className="btn upload">
            <Upload size={17} />
            {t('Import backup', 'Sicherung laden')}
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (ev) => {
                const f = ev.target.files?.[0]
                ev.target.value = ''
                P(undefined)
                M('')
                if (f)
                  try {
                    const next = await restore(f)
                    if (
                      next.tasks.some(
                        (q) =>
                          ['learn', 'review'].includes(q.field) &&
                          q.items.some(
                            (i) => !lex.has(i.word) && !next.personal.some((a) => a.word === i.word),
                          ),
                      )
                    )
                      throw Error()
                    P(next)
                  } catch {
                    M(
                      t(
                        'Invalid backup. Nothing was changed.',
                        'Ungültige Sicherung. Nichts wurde verändert.',
                      ),
                    )
                  }
              }}
            />
          </label>
        </div>
        {tmp && (
          <div className="note stack">
            <p>
              {t(
                'Replace current progress with session',
                'Aktuellen Fortschritt ersetzen durch Einheit',
              )}{' '}
              {tmp.session} · {tmp.observations.length} {t('ratings', 'Bewertungen')}?
            </p>
            <div className="row">
              <button
                className="btn primary"
                onClick={() => {
                  replace(tmp)
                  P(undefined)
                  M(t('Restored.', 'Wiederhergestellt.'))
                }}
              >
                {t('Replace progress', 'Fortschritt ersetzen')}
              </button>
              <button className="btn" onClick={() => P(undefined)}>
                {t('Cancel', 'Abbrechen')}
              </button>
            </div>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </div>
      <div className="panel">
        <h3>{t('About this edition', 'Über diese Ausgabe')}</h3>
        <p>
          {t(
            'The schedule uses FSRS with a 90% retention target. Pronunciation playback uses your device’s speech service when available. No AI keys or account required.',
            'FSRS plant mit einem Behaltensziel von 90 %. Die Vorlesefunktion nutzt, sofern verfügbar, die Sprachausgabe des Geräts. Kein KI-Schlüssel oder Konto nötig.',
          )}
        </p>
        <a href="./data/SOURCES.md" target="_blank" rel="noreferrer">
          {t('Word and sentence sources', 'Quellen für Wörter und Sätze')} ↗
        </a>
      </div>
    </>
  )
}
