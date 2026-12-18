import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, stateSchema, type Entry } from '../src/model'
import { makeTask } from '../src/scheduler'
import { accept, parseReport, prompt } from '../src/exchange'
test('report identity, quoted observations, optional evidence and replay protection', () => {
  const s = initial(),
    t = makeTask('talk', 2)
  s.tasks = [t]
  const lex = new Map([['Zeit', { article: 'die' } as Entry]])
  assert.match(prompt(s, t, lex), new RegExp(t.id))
  const raw = {
    version: 1,
    session_id: t.id,
    mode: t.mode,
    turns: 12,
    summary: 'Klar.',
    observations: [{ word: 'Zeit', skill: 'article', rating: 2, evidence: 'die Zeit' }],
    corrections: [],
    expressions: [],
  }
  const pack = (over = {}) => JSON.stringify({ ...raw, ...over })
  for (const invalid of [
    pack({ session_id: 'other' }),
    pack({ mode: 'written' }),
    pack({ extra: true }),
    pack({ observations: [...raw.observations, ...raw.observations] }),
    pack({ turns: -1 }),
  ])
    assert.throws(() => parseReport(invalid, t, s))
  const report = parseReport('```json\n' + pack() + '\n```', t, s)
  accept(s, t, report, lex)
  assert.equal(s.memory['article|Zeit'].reps, 1)
  assert.equal(s.memory['recall|Zeit'], undefined)
  assert.throws(() => accept(s, t, report, lex))
  stateSchema.parse(s)
})
