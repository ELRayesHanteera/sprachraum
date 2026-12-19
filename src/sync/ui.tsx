import { useState, useSyncExternalStore } from 'react'
import { Cloud, CloudOff, CloudCheck, CloudAlert, Download } from 'lucide-react'
import { useBook } from '../context'
import { backup, books, guest } from '../store'
import type { Study, Lang } from '../model'
import { cloud, type Status } from './controller'

const useCloud = () => useSyncExternalStore(cloud.subscribe, cloud.view)
function label(status: Status, t: Lang) {
  const copy: Record<Status, [string, string]> = {
    local: ['Saved on this device', 'Auf diesem Gerät gespeichert'],
    signedOut: ['Sign in to sync', 'Zum Abgleich anmelden'],
    auth: ['Sign in again', 'Erneut anmelden'],
    sending: ['Sending link…', 'Link wird gesendet…'],
    sent: ['Check your email', 'Prüfe deine E-Mails'],
    linkError: ['Sign-in unavailable', 'Anmeldung fehlgeschlagen'],
    pending: ['Saved here · sync pending', 'Gespeichert · Abgleich ausstehend'],
    working: ['Syncing…', 'Abgleich läuft…'],
    synced: ['Synced', 'Abgeglichen'],
    offline: ['Offline · saved here', 'Offline · lokal gespeichert'],
    retry: ['Saved here · retrying sync', 'Gespeichert · neuer Versuch folgt'],
    conflict: ['Two copies need review', 'Zwei Versionen prüfen'],
  }
  return t(...copy[status])
}
export function SyncStatus() {
  const { t, go, fail } = useBook()
  const { status, configured } = useCloud()
  if (fail || !configured) return null
  const warn = ['retry', 'conflict', 'auth', 'linkError'].includes(status)
  const Icon = warn
    ? CloudAlert
    : status === 'offline'
      ? CloudOff
      : status === 'synced'
        ? CloudCheck
        : Cloud
  return (
    <button onClick={() => go('settings')} className={'syncStatus line' + (warn ? ' warning' : '')}>
      <Icon size={16} />
      {label(status, t)}
    </button>
  )
}

function Setup() {
  const { t } = useBook()
  const [invalid, setInvalid] = useState(false)
  return (
    <details>
      <summary>{t('Connect a Supabase project', 'Supabase-Projekt verbinden')}</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          try {
            setInvalid(!cloud.configure(String(form.get('url')), String(form.get('key'))))
          } catch {
            setInvalid(true)
          }
        }}
      >
        <p>
          {t(
            'Only enter the URL and publishable key of a project you control. Use the same project on every device.',
            'Verwende nur URL und öffentlichen Schlüssel deines eigenen Projekts. Nutze auf allen Geräten dasselbe Projekt.',
          )}
        </p>
        <label>
          {t('Project URL', 'Projekt-URL')}
          <input name="url" type="url" required placeholder="https://….supabase.co" />
        </label>
        <label>
          {t('Publishable key', 'Öffentlicher Schlüssel')}
          <input name="key" required autoComplete="off" placeholder="sb_publishable_…" />
        </label>
        {invalid && (
          <p role="alert">
            {t(
              'Check the project URL and publishable key. Open the site over HTTPS or localhost.',
              'Prüfe Projekt-URL und öffentlichen Schlüssel. Nutze HTTPS oder localhost.',
            )}
          </p>
        )}
        <button className="btn">{t('Save project', 'Projekt speichern')}</button>
        <a
          href="https://github.com/ELRayesHanteera/sprachraum/blob/main/docs/sync.md"
          target="_blank"
          rel="noreferrer"
        >
          {t('Setup guide', 'Anleitung')}
        </a>
      </form>
    </details>
  )
}
function Review() {
  const { t } = useBook()
  const { choice } = useCloud()
  const [keep, set] = useState<'local' | 'cloud'>()
  if (!choice) return null
  function row(key: 'local' | 'cloud', title: string, record: Study) {
    return (
      <div className="syncCopy">
        <b>{title}</b>
        <small>
          {t('Session', 'Einheit')} {record.session} · {record.observations.length}{' '}
          {t('ratings', 'Bewertungen')} · {record.personal.length} {t('personal words', 'eigene Wörter')}
        </small>
        {record.tasks
          .filter((q) => q.notes || q.attempt)
          .map((q) => (
            <p key={q.id}>{(q.attempt?.guess || q.notes).slice(0, 160)}</p>
          ))}
        <div className="row">
          <button className="btn" onClick={() => backup(record)}>
            <Download size={15} />
            {t('Backup', 'Sicherung')}
          </button>
          <button className="btn" onClick={() => set(key)}>
            {key === 'local'
              ? t('Use this device', 'Gerät übernehmen')
              : t('Use cloud', 'Cloud übernehmen')}
          </button>
        </div>
      </div>
    )
  }
  return (
    <section className="note stack">
      <p>
        {t(
          'Both copies changed in the same place. Choose one to use on all devices. The other stays here as a recovery copy.',
          'Beide Versionen wurden an derselben Stelle geändert. Wähle eine für alle Geräte. Die andere bleibt hier als Sicherung erhalten.',
        )}
      </p>
      {row('local', t('This device', 'Dieses Gerät'), choice.seen.book)}
      {row('cloud', 'Cloud', choice.remote)}
      {keep && (
        <div className="row">
          <button className="btn primary" onClick={() => void cloud.resolve(keep)}>
            {keep === 'local'
              ? t('Replace cloud copy', 'Cloud-Version ersetzen')
              : t('Replace device copy', 'Geräteversion ersetzen')}
          </button>
          <button className="btn" onClick={() => set(undefined)}>
            {t('Cancel', 'Abbrechen')}
          </button>
        </div>
      )}
    </section>
  )
}
export function SyncSettings() {
  const { t, fail } = useBook()
  const view = useCloud()
  const { signed, status } = view
  const [email, setEmail] = useState('')
  const [leaving, setLeaving] = useState(false)
  return (
    <section className="panel stack syncPanel">
      <div className="between">
        <h2>{t('Device sync', 'Geräteabgleich')}</h2>
        {!fail && <small role="status">{label(status, t)}</small>}
      </div>
      {!view.configured ? (
        <Setup />
      ) : signed ? (
        <>
          <span>{view.email}</span>
          {view.last && (
            <small>
              {t('Last checked', 'Zuletzt geprüft')} · {new Date(view.last).toLocaleString()}
            </small>
          )}
          {status === 'retry' && (
            <p>
              {t(
                'Your changes are saved in this browser. Sync will retry automatically when the service is available.',
                'Deine Änderungen sind im Browser gespeichert. Der Abgleich wird automatisch erneut versucht.',
              )}
            </p>
          )}
          {view.choice && <Review key={view.choice.version + '-' + view.choice.seen.book.revision} />}
        </>
      ) : (
        <>
          <p>
            {t(
              'Use a trusted device. Your study record, including notes, will sync with your account. Offline copies stay in this browser. Open the sign-in link in this same browser.',
              'Verwende ein vertrauenswürdiges Gerät. Das Lernbuch mit Notizen wird über dein Konto abgeglichen. Offline-Kopien bleiben im Browser. Öffne den Anmeldelink im selben Browser.',
            )}
          </p>
          {status === 'sent' ? (
            <p>
              {t(
                'If this email belongs to the study account, a link is on its way.',
                'Wenn diese Adresse zum Lernkonto gehört, erhältst du einen Link.',
              )}
            </p>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                void cloud.send(email)
              }}
            >
              <label>
                {t('Account email', 'E-Mail-Adresse')}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <button disabled={!!fail || status === 'sending'} className="btn primary">
                {t('Email a sign-in link', 'Anmeldelink senden')}
              </button>
            </form>
          )}
          {status === 'linkError' && (
            <small>
              {t(
                'Check your connection and account. A link expires after use. Wait before requesting a new one.',
                'Prüfe Verbindung und Konto. Ein Link gilt nur einmal. Warte vor einem neuen Versuch.',
              )}
            </small>
          )}
        </>
      )}
      {view.recovery && (
        <button
          className="btn"
          onClick={async () => {
            const copy = await books.recovery()
            if (copy) backup(copy)
          }}
        >
          <Download size={16} />
          {t('Export previous copy', 'Vorherige Version exportieren')}
        </button>
      )}
      {books.scope !== guest &&
        (leaving ? (
          <div className="note stack">
            <p>
              {t(
                'Sync will stop. Unsynced changes remain in this browser until you sign back in.',
                'Der Abgleich wird angehalten. Lokale Änderungen bleiben bis zur erneuten Anmeldung im Browser.',
              )}
            </p>
            <div className="row">
              <button className="btn primary" onClick={() => void cloud.signOut()}>
                {t('Sign out here', 'Hier abmelden')}
              </button>
              <button className="btn" onClick={() => setLeaving(false)}>
                {t('Cancel', 'Abbrechen')}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button className="btn" onClick={() => setLeaving(true)}>
              {t('Sign out', 'Abmelden')}
            </button>
          </div>
        ))}
    </section>
  )
}
