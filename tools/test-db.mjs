import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { basename, dirname } from 'node:path'
import { join } from 'node:path'
import { createServer } from 'node:net'

// Never execute the fixture against a configured or preexisting cluster.
const socket = createServer()
await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve))
const port = String(socket.address().port)
await new Promise((resolve) => socket.close(resolve))
mkdirSync('.tmp', { recursive: true })
const root = realpathSync('.tmp')
if (dirname(root) !== realpathSync('.')) throw Error('Unexpected temporary folder')
const dir = mkdtempSync(join(root, 'sprachraum-db-'))
const data = join(dir, 'cluster'),
  log = join(dir, 'server.log'),
  pwd = join(dir, 'password')
const pass = randomUUID()
const run = (name, args) =>
  execFileSync(name, args, {
    windowsHide: true,
    stdio: name === 'pg_ctl' ? ['ignore', 'ignore', 'inherit'] : ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PGPASSWORD: pass, PGOPTIONS: '-c plpgsql.check_asserts=on' },
  })
let running = false
try {
  writeFileSync(pwd, pass + '\n', { mode: 0o600 })
  run('initdb', [
    '-D',
    data,
    '--no-locale',
    '--encoding=UTF8',
    '-U',
    'testadmin',
    '-A',
    'scram-sha-256',
    '--pwfile=' + pwd,
  ])
  run('pg_ctl', ['-D', data, '-l', log, '-w', '-t', '20', '-o', '-h 127.0.0.1 -p ' + port, 'start'])
  running = true
  run('psql', [
    '-h',
    '127.0.0.1',
    '-p',
    port,
    '-d',
    'postgres',
    '-U',
    'testadmin',
    '-X',
    '-q',
    '-v',
    'ON_ERROR_STOP=1',
    '-f',
    'tests/postgres.sql',
  ])
  console.log(
    'PostgreSQL · schema, RLS, two identities, rollback, CAS, retry receipts and tombstones passed',
  )
} catch (err) {
  if (!running) {
    try {
      console.error(readFileSync(log, 'utf8').slice(-500))
    } catch {}
  }
  throw err
} finally {
  if (running) run('pg_ctl', ['-D', data, '-w', '-m', 'fast', 'stop'])
  if (dirname(realpathSync(dir)) !== root || !/^sprachraum-db-[a-z0-9]+$/i.test(basename(dir)))
    throw Error('Unexpected test folder')
  rmSync(dir, { recursive: true, force: true })
}
